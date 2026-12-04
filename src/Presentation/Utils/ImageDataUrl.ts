/** Converts UTCLSDMAPI base64 image content to a browser data URL using common file signatures. */
export function toImageDataUrl(value: string | null): string | null
{
    if (value === null)
    {
        return null;
    }

    const normalized = value.trim();
    if (normalized.length === 0)
    {
        return null;
    }
    if (normalized.startsWith("data:"))
    {
        return normalized;
    }

    let mediaType = "image/jpeg";
    if (normalized.startsWith("iVBOR"))
    {
        mediaType = "image/png";
    }
    else if (normalized.startsWith("R0lGOD"))
    {
        mediaType = "image/gif";
    }
    else if (normalized.startsWith("UklGR"))
    {
        mediaType = "image/webp";
    }

    return `data:${mediaType};base64,${normalized}`;
}
