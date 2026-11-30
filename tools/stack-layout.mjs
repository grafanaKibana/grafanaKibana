// Lays out the Tech Stack tags (assets/stack/*.svg) and sets the README image heights to match.
//
//   cd tools && npm install && npx playwright install chromium   # once
//   node tools/stack-layout.mjs
//
// Tags sit on a 12-column grid, and each row splits its width evenly, so rows with the same number of tags
// line up. For every panel and layout this measures each tag's label in Chromium and picks the fewest rows
// in which every tag keeps 10px of pill padding at the layout's design width, and still 5px at the
// narrowest width that layout is shown at (the padding tightens below the design width). It prefers rows
// of one size, then the least reordering. Panels shown side by side get the same number of rows.
//
// Label widths depend on the fonts installed where this runs, so results can differ slightly by machine.
// Run it after adding, removing or renaming a tag; adding a panel or layout also needs the SVG markup,
// the README <picture> and the tables below.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const stack = path.join(repo, 'assets/stack');
const PAD = 10, TIGHT_PAD = 5, GAP = 4;
// [design width, narrowest width] of each panel per layout, from the README media queries and GitHub's
// profile page: full padding on 360px phones and ~1000px windows, tight padding down to 320px phones.
const PHONE = [278, 238], HALF = [330, 297];
const LAYOUTS = {
  'ai-ml': { wide: [814, 814], paired: [594, 594], stacked: [361, 361], phone: PHONE },
  languages: { wide: HALF, stacked: [361, 361], phone: PHONE },
  backend: { wide: HALF, stacked: [361, 361], phone: PHONE },
  data: { wide: [407, 407], paired: HALF, stacked: [361, 361], phone: PHONE },
  cloud: { wide: [407, 407], paired: HALF, stacked: [361, 361], phone: PHONE },
  observability: { wide: HALF, stacked: [361, 361], phone: PHONE },
  'ai-tools': { wide: HALF, stacked: [361, 361], phone: PHONE },
};
// Panels shown side by side must be equally tall.
const PAIRS = [['wide', 'languages', 'backend'], ['wide', 'data', 'cloud'], ['wide', 'observability', 'ai-tools'], ['paired', 'data', 'cloud']];
const BLOCK_START = '    /* Without a layout fragment, use the wide grid. */\n';
const height = rows => 50 + 36 * rows; // heading and padding, then 32px rows with 4px gaps
const compare = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };

// Splits the tags into exactly `rows` rows with sizes dividing 12, each tag fitting its share of the row.
function group(widths, [inner, innerMin], rows) {
  const share = (width, k) => (width - (k - 1) * GAP) / k;
  const fits = (w, k) => w + 2 * PAD <= share(inner, k) && w + 2 * TIGHT_PAD <= share(innerMin, k);
  const n = widths.length, compositions = [];
  (function compose(left, acc) {
    if (acc.length === rows) { if (left === 0) compositions.push(acc); return; }
    for (const k of [6, 4, 3, 2, 1]) if (k <= left) compose(left - k, [...acc, k]);
  })(n, []);
  let best = null;
  for (const sizes of compositions) {
    const slots = sizes.flatMap(k => Array(k).fill(k));
    let bestCost = Infinity, bestOrder = null;
    (function assign(slot, used, order, cost) {
      if (cost >= bestCost) return;
      if (slot === n) { bestCost = cost; bestOrder = order; return; }
      for (let i = 0; i < n; i++) if (!used[i] && fits(widths[i], slots[slot])) {
        used[i] = true; assign(slot + 1, used, [...order, i], cost + Math.abs(i - slot)); used[i] = false;
      }
    })(0, Array(n).fill(false), [], 0);
    if (!bestOrder) continue;
    const score = [new Set(sizes).size, bestCost, -sizes[0]];
    if (!best || compare(score, best.score) < 0) best = { score, sizes, order: bestOrder };
  }
  return best;
}

const browser = await chromium.launch();
const page = await browser.newPage();
const panels = {};
for (const name of Object.keys(LAYOUTS)) {
  const file = path.join(stack, `${name}.svg`);
  const svg = fs.readFileSync(file, 'utf8');
  if (!svg.includes(BLOCK_START)) throw new Error(`${name}.svg: no generated layout block`);
  const info = { svg, widths: null, inner: {} };
  for (const [layout, sizes] of Object.entries(LAYOUTS[name])) for (const [i, w] of sizes.entries()) {
    await page.setViewportSize({ width: w, height: 400 });
    await page.goto(`file://${file}?measure=${layout}-${w}#${layout}-light`);
    const m = await page.evaluate(() => ({
      inner: document.querySelector('.badges').clientWidth,
      widths: [...document.querySelectorAll('.badge')].map(b => {
        const r = [...b.children].map(c => c.getBoundingClientRect());
        return Math.ceil(Math.max(...r.map(x => x.right)) - Math.min(...r.map(x => x.left)));
      }),
    }));
    (info.inner[layout] ??= [])[i] = m.inner;
    info.widths ??= m.widths;
  }
  panels[name] = info;
}
await browser.close();

const rows = {};
for (const [name, p] of Object.entries(panels)) for (const layout of Object.keys(LAYOUTS[name])) {
  let r = 1;
  while (!group(p.widths, p.inner[layout], r)) if (++r > p.widths.length) throw new Error(`${name} ${layout}: a tag does not fit`);
  (rows[name] ??= {})[layout] = r;
}
for (const [layout, a, b] of PAIRS) rows[a][layout] = rows[b][layout] = Math.max(rows[a][layout], rows[b][layout]);

const heights = {};
for (const [name, p] of Object.entries(panels)) {
  let css = '';
  for (const layout of Object.keys(LAYOUTS[name])) {
    const g = group(p.widths, p.inner[layout], rows[name][layout]);
    const span = g.sizes.flatMap(k => Array(k).fill(12 / k));
    const sel = `:is(#${layout}-light, #${layout}-dark):target ~ foreignObject `;
    const placement = g.order.map((tag, slot) => `.badge:nth-of-type(${tag + 1}) { order: ${slot}; grid-column: span ${span[slot]}; }`);
    if (layout === 'wide') css += BLOCK_START + placement.map(r => `    ${r}`).join('\n') + '\n';
    css += `    /* ${layout}: rows of ${g.sizes.join(' + ')} */\n` + placement.map(r => `    ${sel}${r}`).join('\n') + '\n';
    const [design, min] = LAYOUTS[name][layout];
    if (min < design) css += `    @media (max-width: ${design - 1}px) { ${sel}.badge { padding-inline: ${TIGHT_PAD}px; } }\n`;
    (heights[name] ??= {})[layout] = height(rows[name][layout]);
    console.log(`${name.padEnd(13)} ${layout.padEnd(7)} rows of ${g.sizes.join(' + ')}`);
  }
  const start = p.svg.indexOf(BLOCK_START), end = p.svg.indexOf('  </style>', start);
  fs.writeFileSync(path.join(stack, `${name}.svg`), p.svg.slice(0, start) + css + p.svg.slice(end));
}

const readmePath = path.join(repo, 'README.md');
const readme = fs.readFileSync(readmePath, 'utf8').replace(
  /height="\d+"( srcset| src)="\.\/assets\/stack\/([a-z-]+)\.svg\?layout=([a-z]+)-(light|dark)/g,
  (m, attr, name, layout, theme) => `height="${heights[name][layout]}"${attr}="./assets/stack/${name}.svg?layout=${layout}-${theme}`);
fs.writeFileSync(readmePath, readme);
