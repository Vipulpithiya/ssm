/** Default developer name when UTCLSDMAPI brand settings do not provide one. */
export const DefaultDeveloperName = "Cradle Information Technologies Private Limited";

export interface WebsiteLink
{
    readonly href: string;
    readonly label: string;
}

/** "Website: www.example.com" -> "www.example.com". */
function stripLabel(text: string): string
{
    return text.replace(/^[^\p{L}\p{N}+]*[\p{L}&\s]*:\s+/u, "").trim();
}

/** "❤️ Company Name 📱+91 ..." -> "Company Name"; falls back to the default developer name. */
export function toCompanyName(text?: string | null): string
{
    const name = (text ?? "")
        .replace(/^[^\p{L}]+|[^\p{L}.)]+[^\p{L}]*$/gu, "")
        .replace(/\s*\p{Extended_Pictographic}.*$/u, "")
        .trim();
    return name.length > 0 ? name : DefaultDeveloperName;
}

/**
 * Builds a safe external https link from the API website text. Only plain host names
 * (optionally with a path) are accepted, so API data can never inject another URL scheme.
 */
export function toWebsiteLink(text?: string | null): WebsiteLink | null
{
    const label = stripLabel(text ?? "").replace(/^https?:\/\//iu, "").replace(/\/$/u, "");
    return /^[\w-]+(\.[\w-]+)+(\/\S*)?$/u.test(label) ? { href: `https://${label}`, label } : null;
}

/**
 * Removes the website (with or without http(s)://, www. variants are matched literally) from a
 * text that is shown next to the centered website link, so the site is not displayed twice.
 * Separators left dangling at the edges (|, -, ·, ,) are trimmed; the rest of the text is unchanged.
 */
export function withoutWebsite(text: string, website: WebsiteLink | null): string
{
    if (website === null) return text;
    const escaped = website.label.replace(/[.*+?^${}()|[\]\\/]/gu, "\\$&");
    const removed = text.replace(new RegExp(String.raw`(?:https?://)?${escaped}/?`, "giu"), "");
    return removed === text ? text : removed.replace(/^[\s|·,-]+|[\s|·,-]+$/gu, "");
}
