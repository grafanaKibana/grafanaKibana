// Generates the hero buttons (assets/hero/*.svg) and their README picture markup.
//
//   node tools/hero-buttons.mjs
//
// Each button is an SVG wrapping one HTML element styled like a GitHub Primer button: Download résumé is
// a large primary button, the rest are medium secondary buttons, and social links tint their border with
// their icon colour. Corners that would touch a neighbouring button if the gaps between them were closed
// are square; the URL fragment in the README picks which corners stay round (e.g. #dark-tl-tr), and each
// variant has its own ?corners= query so browsers don't reuse a cached rendering. Follower and star counts
// are kept from the existing files; the hourly workflow refreshes them (see .github/scripts/GitHubCounters.cs).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const BUTTONS = {
  followers: {
    title: 'GitHub followers', light: '#57606a', dark: '#b7c1cb',
    caption: 'Followers <span class="count" data-count="followers">0</span>',
    icon: '<svg xmlns="http://www.w3.org/2000/svg" class="icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3"/><path d="M2 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 4 5v1"/></svg>',
  },
  github: {
    title: 'Ask a public question on GitHub', light: '#59636e', dark: '#a5adb6', social: true, caption: 'Ask me',
    icon: '<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="13 8 16 16" width="16" height="16" fill="currentColor"><path fill="currentColor" d="M12 .3A12 12 0 0 0 8.2 23.7Q9 23.7 9 23V21.1C5.7 21.8 5 19.5 5 19.5 4.4 18 3.6 17.7 3.6 17.7 2.6 17 3.7 17 3.7 17 5 17 5.6 18.2 5.6 18.2 6.6 20 8.4 19.5 9 19.2Q9.2 18 9.8 17.6C7.1 17.3 4.3 16.3 4.3 11.6Q4.3 9.8 5.6 8.6C5.4 8 5 6.9 5.6 5.3 5.7 5.3 6.7 5 9 6.5A12 12 0 0 1 15 6.5C17.3 5 18.3 5.3 18.3 5.3 18.9 6.9 18.5 8 18.3 8.5Q19.7 9.7 19.7 11.7C19.6 16.3 16.8 17.3 14.1 17.6Q15 18 15 19.8V23.1Q14.8 23.7 15.7 23.7A12 12 0 0 0 12 .3" transform="translate(13 8)scale(.66667)" /></svg>',
  },
  gmail: {
    title: 'Gmail', light: '#c63d31', dark: '#ef736b', social: true, caption: 'Gmail',
    icon: '<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="13 8 16 16" width="16" height="16" fill="currentColor"><path fill="currentColor" d="M24 5.5V19.4Q23.9 20.9 22.4 21H18.5V11.7L12 16.7 5.5 11.6V21H1.6A1.6 1.6 0 0 1 0 19.4V5.4C0 3.5 2.3 2.4 4 3.5L5.4 4.7 12 9.6 18.5 4.5 20.1 3.5C21.7 2.3 24 3.5 24 5.5" transform="translate(13 8)scale(.66667)" /></svg>',
  },
  leetcode: {
    title: 'LeetCode', light: '#a75e00', dark: '#ffa116', social: true, caption: 'LeetCode',
    icon: '<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="13 8 16 16" width="16" height="16" fill="currentColor"><path fill="currentColor" d="M13.5 0A1 1 0 0 0 12.5.4L7.1 6.2 3.3 10.4A5 5 0 0 0 2 12.4L1.9 13A6 6 0 0 0 2 15.3L2.4 16.3A6 6 0 0 0 3.6 18.2L8 22.4A6 6 0 0 0 16 22.4L18.5 19.8Q19 19 18.4 18A1.4 1.4 0 0 0 16.4 18L14 20.5A3 3 0 0 1 9.8 20.4L5.5 16.2A3 3 0 0 1 4.5 13.9L4.8 13.4 5.3 12.2 9 8.2C10.1 7 12.3 6.7 13.6 7.7L17 10.7Q18 11.4 19 10.5A1.4 1.4 0 0 0 18.8 8.5L15.3 5.7Q14 4.7 12.5 4.5L14.5 2.3A1.4 1.4 0 0 0 13.5 0M10.6 12.8A1.4 1.4 0 0 0 9.2 14.2 1.4 1.4 0 0 0 10.6 15.6H20.8A1.4 1.4 0 0 0 22.2 14.2 1.4 1.4 0 0 0 20.8 12.8z" transform="translate(13 8)scale(.66667)" /></svg>',
  },
  linkedin: {
    title: 'LinkedIn', light: '#0a66c2', dark: '#55a6ec', social: true, caption: 'LinkedIn',
    icon: '<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="13 8 16 16" width="16" height="16" fill="currentColor"><path fill="currentColor" d="M416 32H31.9A32 32 0 0 0 0 64.3V447.7A32 32 0 0 0 31.9 480H416C433.6 480 448 465.5 448 447.7V64.3A32 32 0 0 0 416 32M135.4 416H69V202.2H135.5zM102.2 173A38.5 38.5 0 1 1 102.2 96 38.5 38.5 0 0 1 102.2 173M384.3 416H317.9V312C317.9 287.2 317.4 255.3 283.4 255.3 248.8 255.3 243.5 282.3 243.5 310.2V416H177.1V202.2H240.8V231.4H241.7C250.6 214.6 272.3 196.9 304.6 196.9 371.8 196.9 384.3 241.2 384.3 298.8z" transform="translate(13 8)scale(.03125)" /></svg>',
  },
  resume: {
    title: 'Download résumé', primary: true, caption: 'Download résumé',
    icon: '<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>',
  },
  stars: {
    title: 'GitHub stars', light: '#9a6700', dark: '#e9b837',
    caption: 'Stars <span class="count" data-count="stars">0</span>',
    icon: '<svg xmlns="http://www.w3.org/2000/svg" class="icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="m12 3 2.8 5.7 6.3.9-4.6 4.5 1.1 6.3-5.6-3-5.6 3 1.1-6.3L3 9.6l6.2-.9z"/></svg>',
  },
  telegram: {
    title: 'Telegram', light: '#087da9', dark: '#35b7eb', social: true, caption: 'Telegram',
    icon: '<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="13 8 16 16" width="16" height="16" fill="currentColor"><path fill="currentColor" d="M12 0A12 12 0 0 0 0 12 12 12 0 0 0 12 24 12 12 0 0 0 24 12 12 12 0 0 0 12 0M17 7.2 17.3 7.4 17.5 7.7V8.2C17.5 10 16.7 14.7 16.3 16.8Q15.9 18 15.4 18 14.4 18 13.4 17.1L10.9 15.3C9.6 14.5 10.4 14.1 11.1 13.4L14.4 10.2V10H14L9 13.2Q8.2 13.8 7.7 13.8 6.9 13.7 5.8 13.3 4.6 13.1 4.5 12.5 4.5 12.2 5.5 12z" transform="translate(13 8)scale(.66667)" /></svg>',
  },
};

// Corners that stay round in each layout; the résumé button is always fully round.
// Desktop: Followers, Résumé, Stars over LinkedIn, Gmail, Telegram, LeetCode, Ask me.
// Phones: Résumé, then Followers|Stars, LinkedIn|Gmail, Telegram|LeetCode, Ask me.
const DESKTOP = { followers: 'tl', stars: 'tr', linkedin: 'bl', gmail: 'none', telegram: 'none', leetcode: 'none', github: 'br' };
const MOBILE = { github: 'bl-br' };
const NAMES = { tl: 'top-left', tr: 'top-right', bl: 'bottom-left', br: 'bottom-right' };
const CORNER_PROPS = { tl: 'border-top-left-radius', tr: 'border-top-right-radius', bl: 'border-bottom-left-radius', br: 'border-bottom-right-radius' };
const SECONDARY = { light: { bg: '#f6f8fa', border: '#d1d9e0', fg: '#25292e' }, dark: { bg: '#212830', border: '#3d444d', fg: '#f0f6fc' } };
const PRIMARY = { light: { bg: '#1f883d', border: 'rgba(31, 35, 40, .15)', fg: '#ffffff' }, dark: { bg: '#238636', border: 'rgba(240, 246, 252, .1)', fg: '#ffffff' } };
const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif';
const LARGE = 40, MEDIUM = 32; // Primer button heights

const rules = (sel, t, icon) =>
  `${sel}.button { background: ${t.bg}; border-color: ${t.border}; color: ${t.fg}; }\n` +
  `    ${sel}.icon { color: ${icon}; }`;

function describe(id) {
  const [theme, ...corners] = id.split('-');
  let text = { auto: 'System', light: 'Light', dark: 'Dark' }[theme] + ' appearance';
  if (corners.length) text += corners[0] === 'none' ? ', square corners' : ', round ' + corners.map(c => NAMES[c]).join(' and ') + ' only';
  return `  <desc id="${id}">${text}</desc>`;
}

function render(name, b, count) {
  const size = b.primary ? LARGE : MEDIUM;
  const themes = structuredClone(b.primary ? PRIMARY : SECONDARY);
  const icons = b.primary ? { light: '#ffffff', dark: '#ffffff' } : { light: b.light, dark: b.dark };
  if (b.social) {
    // A faint tint of the icon colour in the default border.
    themes.light.border = `color-mix(in srgb, ${b.light} 20%, #d1d9e0)`;
    themes.dark.border = `color-mix(in srgb, ${b.dark} 20%, #3d444d)`;
  }
  const ids = ['light', 'dark'];
  if (!b.primary) for (const corners of new Set([DESKTOP[name], MOBILE[name] ?? 'none'])) for (const theme of ['auto', 'light', 'dark']) ids.push(`${theme}-${corners}`);

  let cornerCss = '', sheenCss = '', sheen = '';
  if (b.primary) {
    sheen = '<span class="sheen"></span>';
    sheenCss = `
    .sheen { position: absolute; inset: -18px -40px; opacity: 0;
      background: radial-gradient(closest-side, rgba(255, 249, 219, .33), rgba(255, 244, 202, .12) 44%, rgba(255, 244, 202, 0)); }
    @media (prefers-reduced-motion: no-preference) {
      .sheen { opacity: .5; animation: sheen 12s ease-in-out infinite; }
      @keyframes sheen {
        0% { transform: translateX(-115%) skewX(-24deg); }
        10%, 100% { transform: translateX(115%) skewX(-24deg); }
      }
    }`;
  } else {
    cornerCss = `
    /* A fragment such as #dark-tl-tr keeps only the listed corners round. */
    [id*="-"]:target ~ foreignObject .button { border-radius: 0; }
` + Object.entries(CORNER_PROPS).map(([q, prop]) => `    [id*="-${q}"]:target ~ foreignObject .button { ${prop}: 6px; }`).join('\n');
  }
  const caption = count === undefined ? b.caption : b.caption.replace(/(data-count="\w+">)[^<]*/, `$1${count}`);
  const narrow = b.primary ? '\n      .button { font-size: 12.5px; }' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" role="img" aria-labelledby="title">
  <title id="title">${b.title}</title>
  <style>
    .slot { box-sizing: border-box; height: 100%; display: flex; align-items: flex-end; padding: 0 2.5px 2px; }
    .button {
      box-sizing: border-box; position: relative; overflow: hidden; width: 100%; height: ${size}px;
      display: flex; align-items: center; justify-content: center; gap: 8px; padding: 0 8px;
      border: 1px solid; border-radius: 6px; white-space: nowrap;
      font: 500 14px/20px ${FONT};
    }
    .icon { flex: none; width: 16px; height: 16px; }
    .count { font-weight: 600; }
    ${rules('', themes.light, icons.light)}
    @media (max-width: 145px) {
      .icon { display: none; }${narrow}
    }
    @media (prefers-color-scheme: dark) {
      ${rules('', themes.dark, icons.dark).replace('\n    ', '\n      ')}
    }
    ${rules('[id^="light"]:target ~ foreignObject ', themes.light, icons.light)}
    ${rules('[id^="dark"]:target ~ foreignObject ', themes.dark, icons.dark)}${sheenCss}${cornerCss}
  </style>
${ids.map(describe).join('\n')}
  <!-- The button sits at the bottom of its slot, so it lines up with a taller neighbour in its row. -->
  <foreignObject width="100%" height="100%">
    <div xmlns="http://www.w3.org/1999/xhtml" class="slot">
      <div class="button">${sheen}${b.icon}<span>${caption}</span></div>
    </div>
  </foreignObject>
</svg>
`;
}

for (const [name, b] of Object.entries(BUTTONS)) {
  const file = path.join(repo, 'assets/hero', `${name}.svg`);
  const existing = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const count = existing.match(new RegExp(`data-count="${name}">([^<]*)<`))?.[1];
  fs.writeFileSync(file, render(name, b, count));
}

// README: corner fragments and slot heights. Desktop's first row is as tall as the large résumé button.
const readmePath = path.join(repo, 'README.md');
let readme = fs.readFileSync(readmePath, 'utf8');
const start = readme.indexOf('<!-- The RTL span'), end = readme.indexOf('</p>', start);
const hero = readme.slice(start, end).replace(/<picture>[\s\S]*?<\/picture>/g, pic => {
  const desktop = pic.includes('(max-width: 959px)');
  const name = pic.match(/assets\/hero\/(\w+)\.svg/)[1];
  const tall = name === 'resume' || (desktop && (name === 'followers' || name === 'stars'));
  pic = pic.replace(/height="(36|44)"/g, `height="${tall ? LARGE + 4 : MEDIUM + 4}"`);
  if (name === 'resume') return pic;
  const c = desktop ? DESKTOP[name] : MOBILE[name] ?? 'none';
  return pic
    .replace(new RegExp(`${name}\\.svg\\?appearance=(light|dark)&amp;corners=[a-z-]+#\\1-[a-z-]+"`, 'g'), `${name}.svg?appearance=$1&amp;corners=${c}#$1-${c}"`)
    .replace(new RegExp(`${name}\\.svg\\?corners=[a-z-]+#auto-[a-z-]+"`, 'g'), `${name}.svg?corners=${c}#auto-${c}"`);
});
fs.writeFileSync(readmePath, readme.slice(0, start) + hero + readme.slice(end));
