const SearchTokenSeparator = /[\s|]+/u;

/** Splits a search query into unique, case-insensitive AND-match tokens. */
export function createSearchTokens(query: string | null | undefined): readonly string[]
{
    const value = query?.trim() ?? "";
    if (value.length === 0)
    {
        return [];
    }

    const tokens: string[] = [];
    const seen = new Set<string>();
    for (const part of value.split(SearchTokenSeparator))
    {
        const token = part.toLowerCase();
        if (token.length > 0 && !seen.has(token))
        {
            seen.add(token);
            tokens.push(token);
        }
    }

    return tokens;
}

/** Builds one reusable lower-case search string from scalar values. */
export function createSearchText(values: readonly unknown[]): string
{
    const parts: string[] = [];
    for (const value of values)
    {
        if (typeof value === "string" || typeof value === "number" || typeof value === "boolean" || typeof value === "bigint")
        {
            parts.push(String(value).toLowerCase());
        }
    }

    return parts.join("\t");
}

/** Returns true only when every token exists in a prebuilt search string. */
export function matchesSearchText(searchText: string, tokens: readonly string[]): boolean
{
    for (const token of tokens)
    {
        if (!searchText.includes(token))
        {
            return false;
        }
    }

    return true;
}
