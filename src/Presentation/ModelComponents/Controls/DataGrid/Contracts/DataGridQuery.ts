import { createSearchTokens } from "#platform/shared/Search/SearchEngine.ts";
import { DataGridSearchModes, type DataGridSearchMode } from "./DataGridConfiguration.ts";

/** Represents one allowlisted grid sort. */
export interface DataGridSort
{
    readonly descending: boolean;

    readonly propertyName: string;
}

/** Represents controlled global and per-column search state. */
export interface DataGridSearchState
{
    readonly columnQueries: Readonly<Record<string, string>>;

    readonly globalQuery: string;

    readonly mode: DataGridSearchMode;
}

/** Represents one server-owned grid query. */
export interface DataGridQuery
{
    readonly grouping: readonly string[];

    readonly pageNumber: number;

    readonly pageSize: number;

    readonly search: DataGridSearchState;

    readonly sorting: readonly DataGridSort[];
}

/** Supplies trusted starting values for a grid query. */
export interface DataGridQueryOverrides
{
    /** Initial ordered grouping property names. */
    readonly grouping?: readonly string[];

    /** One-based initial page number. */
    readonly pageNumber?: number;

    /** Initial number of rows per page. */
    readonly pageSize?: number;

    /** Initial committed search state. */
    readonly search?: DataGridSearchState;

    /** Initial ordered sort definitions. */
    readonly sorting?: readonly DataGridSort[];
}

function positiveInteger(value: number | undefined, fallback: number): number
{
    return value === undefined || !Number.isFinite(value) ? fallback : Math.max(1, Math.trunc(value));
}

/** Creates a normalized one-based grid query. */
export function createDataGridQuery(overrides: DataGridQueryOverrides = {}): DataGridQuery
{
    return {
        grouping: overrides.grouping ?? [],
        pageNumber: positiveInteger(overrides.pageNumber, 1),
        pageSize: positiveInteger(overrides.pageSize, 10),
        search: overrides.search ?? { columnQueries: {}, globalQuery: "", mode: DataGridSearchModes.Global },
        sorting: overrides.sorting ?? [],
    };
}

/** Drops query references to removed columns without disturbing the current page unnecessarily. */
export function reconcileDataGridQuery(query: DataGridQuery, columnIds: readonly string[]): DataGridQuery
{
    const known = new Set(columnIds);
    if (query.grouping.every((id) => known.has(id)) && query.sorting.every((sort) => known.has(sort.propertyName)) && Object.keys(query.search.columnQueries).every((id) => known.has(id)))
    {
        return query;
    }

    const grouping = query.grouping.filter((id) => known.has(id));
    const sorting = query.sorting.filter((sort) => known.has(sort.propertyName));
    const columnQueries = Object.fromEntries(Object.entries(query.search.columnQueries).filter(([ id ]) => known.has(id)));

    return { ...query, grouping, sorting, pageNumber: 1, search: { ...query.search, columnQueries } };
}

/** Reports a meaningful search independently of whitespace and empty column inputs. */
export function hasDataGridSearch(search: DataGridSearchState): boolean
{
    return search.mode === "global" ? createSearchTokens(search.globalQuery).length > 0 : Object.values(search.columnQueries).some((query) => createSearchTokens(query).length > 0);
}
