/** Keeps a generated accent's hue while making text and focus readable on light surfaces. */
export function getReadablePrimaryColor(color: string): string
{
    if (!/^#[\da-f]{6}$/iu.test(color))
    {
        return color;
    }
    let channels = [ Number.parseInt(color.slice(1, 3), 16), Number.parseInt(color.slice(3, 5), 16), Number.parseInt(color.slice(5, 7), 16) ];

    for (let step = 0; step < 24; step += 1)
    {
        const [ red = 0, green = 0, blue = 0 ] = channels.map((channel) =>
        {
            const value = channel / 255;

            return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        });
        const luminance = red * 0.2126 + green * 0.7152 + blue * 0.0722;
        // Leave contrast headroom for the accent's lightly tinted selected surfaces.
        if (1.05 / (luminance + 0.05) >= 5)
        {
            return `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
        }
        channels = channels.map((channel) => Math.floor(channel * 0.94));
    }

    return "#000000";
}
