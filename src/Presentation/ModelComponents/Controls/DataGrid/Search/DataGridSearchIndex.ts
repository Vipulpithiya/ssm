import { createSearchText, createSearchTokens, matchesSearchText } from "#platform/shared/Search/SearchEngine.ts";
import type { CompiledDataGridColumn, DataGridFormatOptions } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import { formatDataGridValue } from "#platform/controls/DataGrid/Formatting/DataGridValueFormatter.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridSearchState } from "#platform/controls/DataGrid/Contracts/DataGridQuery.ts";

/** Stores one row and its prebuilt global and per-column search documents. */
export interface IndexedDataGridRow<TRow extends DataGridRow = DataGridRow>
{
    readonly columnText: Readonly<Record<string, string>>;

    readonly globalText: string;

    readonly row: TRow;
}

/** Compact structured-cloneable search data sent to the worker. */
export interface DataGridSearchDocument
{
    readonly columnText: Readonly<Record<string, string>>;

    readonly globalText: string;
}

/** Builds search documents only when rows, searchable columns or formatters change. */
export function createDataGridSearchIndex<TRow extends DataGridRow = DataGridRow>(rows: readonly TRow[], columns: readonly CompiledDataGridColumn[], formatOptions?: DataGridFormatOptions): readonly IndexedDataGridRow<TRow>[]
{
    const searchableColumns: CompiledDataGridColumn[] = [];
    for (const column of columns)
    {
        if (column.searchable && !column.hidden)
        {
            searchableColumns.push(column);
        }
    }

    return rows.map((row): IndexedDataGridRow<TRow> =>
    {
        const columnText: Record<string, string> = {};
        const globalValues: unknown[] = [];
        for (const column of searchableColumns)
        {
            const rawValue = row[column.propertyName];
            const formattedValue = formatDataGridValue(column, rawValue, formatOptions);
            let searchText: string;
            if (typeof rawValue === "string" && rawValue === formattedValue)
            {
                const normalized = rawValue.toLowerCase();
                searchText = `${normalized}\t${normalized}`;
            }
            else
            {
                searchText = createSearchText([ rawValue, formattedValue ]);
            }
            columnText[column.propertyName] = searchText;
            globalValues.push(searchText);
        }

        return { columnText, globalText: globalValues.join("\t"), row };
    });
}

/** Filters prebuilt search documents with the shared space/pipe AND-token rules. */
export function filterDataGridRows<TRow extends DataGridRow = DataGridRow>(index: readonly IndexedDataGridRow<TRow>[], search: DataGridSearchState): readonly TRow[]
{
    if (search.mode === "global")
    {
        const tokens = createSearchTokens(search.globalQuery);
        const rows: TRow[] = [];
        for (const entry of index)
        {
            if (tokens.length === 0 || matchesSearchText(entry.globalText, tokens))
            {
                rows.push(entry.row);
            }
        }

        return rows;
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
    if (columnSearches.length === 0)
    {
        return index.map((entry) => entry.row);
    }
    const rows: TRow[] = [];
    for (const entry of index)
    {
        if (columnSearches.every((columnSearch) => matchesSearchText(entry.columnText[columnSearch.propertyName] ?? "", columnSearch.tokens)))
        {
            rows.push(entry.row);
        }
    }

    return rows;
}

/** Removes row objects before search documents cross the worker boundary. */
export function createDataGridSearchDocuments<TRow extends DataGridRow = DataGridRow>(index: readonly IndexedDataGridRow<TRow>[]): readonly DataGridSearchDocument[]
{
    return index.map((entry) => ({ columnText: entry.columnText, globalText: entry.globalText }));
}
