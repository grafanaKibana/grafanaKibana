using System.Buffers.Binary;
using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;

internal static class FeaturedCovers
{
    private const string Raw = "https://raw.githubusercontent.com/grafanaKibana/";
    // The Ubuntu runner supplies libgd through its PHP GD extension.
    private const string Codec = "libgd.so.3";
    // Primer's 6px radius at the ~400px width a 1600px cover is shown at on desktop and phones.
    private const int Radius = 24;

    private static readonly (string Name, string Captures)[] Projects =
    [
        ("portfolio", "web-portfolio-v2/HEAD/public/projects/web-portfolio-v2"),
        ("devbook", "devbook.zip/HEAD/docs/assets/product-captures"),
        ("tabsdown", "obsidian-tabsdown/HEAD/docs/assets/product-captures"),
        ("colsdown", "obsidian-colsdown/HEAD/docs/assets/product-captures"),
    ];

    internal static async Task RefreshAsync(HttpClient http)
    {
        foreach (string theme in new[] { "light", "dark" })
        {
            string name = theme == "light" ? "hero.png" : "hero-dark.png";
            var covers = new Dictionary<string, byte[]>();
            foreach ((string project, string captures) in Projects)
            {
                byte[] png = await http.GetByteArrayAsync($"{Raw}{captures}/{name}");
                (int width, int height) = Dimensions(png);
                covers[project] = png;
                await SaveAsync($"assets/featured/{project}-{theme}.png", Round(png, (double)width / height));
            }

            // On desktop the portfolio cover sits beside DevBook's, so it is cropped to the same shape.
            (int devbookWidth, int devbookHeight) = Dimensions(covers["devbook"]);
            await SaveAsync($"assets/featured/portfolio-cover-{theme}.png",
                Round(covers["portfolio"], (double)devbookWidth / devbookHeight));
        }
    }

    private static async Task SaveAsync(string destination, byte[] content)
    {
        await File.WriteAllBytesAsync(destination + ".tmp", content);
        File.Move(destination + ".tmp", destination, overwrite: true);
    }

    private static (int Width, int Height) Dimensions(ReadOnlySpan<byte> png)
    {
        ReadOnlySpan<byte> signature = [137, 80, 78, 71, 13, 10, 26, 10];
        if (png.Length < 24 || !png[..8].SequenceEqual(signature)
            || !png[12..16].SequenceEqual("IHDR"u8))
        {
            throw new InvalidDataException("Expected a PNG header.");
        }

        int width = BinaryPrimitives.ReadInt32BigEndian(png[16..]);
        int height = BinaryPrimitives.ReadInt32BigEndian(png[20..]);
        return width > 0 && height > 0
            ? (width, height)
            : throw new InvalidDataException("Invalid PNG dimensions.");
    }

    // Crops the cover to the ratio from its top centre and makes its top corners transparent,
    // so the card below continues it with the same rounded outline.
    private static byte[] Round(byte[] png, double ratio)
    {
        (int sourceWidth, int sourceHeight) = Dimensions(png);
        int width = (int)Math.Min(sourceWidth, Math.Round(sourceHeight * ratio, MidpointRounding.AwayFromZero));
        int height = (int)Math.Min(sourceHeight, Math.Round(width / ratio, MidpointRounding.AwayFromZero));
        using Image source = gdImageCreateFromPngPtr(png.Length, png);
        using Image cover = gdImageCreateTrueColor(width, height);
        if (source.IsInvalid || cover.IsInvalid)
        {
            throw new InvalidDataException("Could not decode or crop the project cover.");
        }

        gdImageAlphaBlending(cover, 0);
        gdImageSaveAlpha(cover, 1);
        gdImageCopy(cover, source, 0, 0, (sourceWidth - width) / 2, 0, width, height);
        for (var y = 0; y < Radius; y++)
        {
            for (var x = 0; x < Radius; x++)
            {
                double coverage = Coverage(x, y);
                if (coverage < 1)
                {
                    Fade(cover, x, y, coverage);
                    Fade(cover, width - 1 - x, y, coverage);
                }
            }
        }

        nint buffer = gdImagePngPtr(cover, out int length);
        if (buffer == 0)
        {
            throw new InvalidDataException("Could not encode the project cover.");
        }

        try
        {
            byte[] result = new byte[length];
            Marshal.Copy(buffer, result, 0, length);
            return result;
        }
        finally
        {
            gdFree(buffer);
        }
    }

    // The share of a corner pixel inside the rounded outline, sampled on a 4x4 grid for smooth edges.
    private static double Coverage(int x, int y)
    {
        var inside = 0;
        for (var i = 0; i < 4; i++)
        {
            for (var j = 0; j < 4; j++)
            {
                double dx = Radius - (x + (i + .5) / 4);
                double dy = Radius - (y + (j + .5) / 4);
                inside += dx * dx + dy * dy <= Radius * Radius ? 1 : 0;
            }
        }

        return inside / 16d;
    }

    private static void Fade(Image image, int x, int y, double coverage)
    {
        // libgd alpha runs from 0 (opaque) to 127 (transparent).
        int color = gdImageGetTrueColorPixel(image, x, y);
        int opacity = 127 - ((color >> 24) & 0x7F);
        int alpha = 127 - (int)Math.Round(opacity * coverage);
        gdImageSetPixel(image, x, y, (color & 0xFFFFFF) | (alpha << 24));
    }

    private sealed class Image() : SafeHandleZeroOrMinusOneIsInvalid(ownsHandle: true)
    {
        protected override bool ReleaseHandle()
        {
            gdImageDestroy(handle);
            return true;
        }
    }

    [DllImport(Codec)]
    private static extern Image gdImageCreateFromPngPtr(int length, byte[] png);

    [DllImport(Codec)]
    private static extern Image gdImageCreateTrueColor(int width, int height);

    [DllImport(Codec)]
    private static extern void gdImageAlphaBlending(Image image, int blending);

    [DllImport(Codec)]
    private static extern void gdImageSaveAlpha(Image image, int save);

    [DllImport(Codec)]
    private static extern void gdImageCopy(Image destination, Image source, int x, int y,
        int sourceX, int sourceY, int width, int height);

    [DllImport(Codec)]
    private static extern int gdImageGetTrueColorPixel(Image image, int x, int y);

    [DllImport(Codec)]
    private static extern void gdImageSetPixel(Image image, int x, int y, int color);

    [DllImport(Codec)]
    private static extern nint gdImagePngPtr(Image image, out int length);

    [DllImport(Codec)]
    private static extern void gdImageDestroy(nint image);

    [DllImport(Codec)]
    private static extern void gdFree(nint buffer);
}
