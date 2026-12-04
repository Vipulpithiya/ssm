import { createSearchTokens, matchesSearchText } from "#platform/shared/Search/SearchEngine.ts";
import type { DataGridSearchState } from "#platform/controls/DataGrid/Contracts/DataGridQuery.ts";
import type { DataGridSearchDocument } from "./DataGridSearchIndex.ts";

/** Finds matching document indexes without allocating row copies. */
export function findDataGridMatchIndexes(documents: readonly DataGridSearchDocument[], search: DataGridSearchState): Uint32Array
{
    const matches: number[] = [];
    if (search.mode === "global")
    {
        const tokens = createSearchTokens(search.globalQuery);
        for (let index = 0; index < documents.length; index += 1)
        {
            const document = documents[index];
            if (document !== undefined && (tokens.length === 0 || matchesSearchText(document.globalText, tokens)))
            {
                matches.push(index);
            }
        }

        return Uint32Array.from(matches);
    }
    const columnSearches: Array<{ readonly propertyName: string; readonly tokens: readonly string[] }> = [];
    for (const [ propertyName, query ] of Object.entries(search.columnQueries))
    {
        const tokens = createSearchTokens(query);
        if (tokens.length > 0)
        {
            columnSearches.push({ propertyName, tokens });
        }
    }
    for (let index = 0; index < documents.length; index += 1)
    {
        const document = documents[index];
        if (document !== undefined && columnSearches.every((columnSearch) => matchesSearchText(document.columnText[columnSearch.propertyName] ?? "", columnSearch.tokens)))
        {
            matches.push(index);
        }
    }

    return Uint32Array.from(matches);
}
