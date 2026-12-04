import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createDataGridQuery, reconcileDataGridQuery, type DataGridQuery, type DataGridQueryOverrides, type DataGridSearchState, type DataGridSort } from "#platform/controls/DataGrid/Contracts/DataGridQuery.ts";
import type { DataGridSearchMode } from "#platform/controls/DataGrid/Contracts/DataGridConfiguration.ts";

/** Configures controlled or uncontrolled headless grid query state. */
export interface UseDataGridOptions
{
    /** Current column IDs for metadata reconciliation. */
    readonly columnIds?: readonly string[];

    /** Supplies the uncontrolled starting query. */
    readonly initialQuery?: DataGridQueryOverrides | undefined;

    /** Receives every committed search, sort or page transition. */
    readonly onQueryChange?: ((query: DataGridQuery) => void) | undefined;

    /** Supplies externally controlled query state. */
    readonly query?: DataGridQuery | undefined;
}

/** Exposes the current query and normalized state transitions for a custom renderer. */
export interface UseDataGridResult
{
    /** Current normalized provider-neutral query. */
    readonly query: DataGridQuery;

    /** Atomically clears query state and restores the originally configured page size. */
    readonly resetQuery: (mode?: DataGridSearchMode, grouping?: readonly string[]) => void;

    /** Commits ordered grouping and resets to the first page. */
    readonly setGrouping: (grouping: readonly string[]) => void;

    /** Changes the one-based page and page size. */
    readonly setPage: (pageNumber: number, pageSize: number) => void;

    /** Commits search and resets to the first page. */
    readonly setSearch: (search: DataGridSearchState) => void;

    /** Commits ordered sorting and resets to the first page. */
    readonly setSorting: (sorting: readonly DataGridSort[]) => void;
}

/** Owns provider-neutral grid query state without rendering UI or issuing requests. */
export function useDataGrid(options: UseDataGridOptions = {}): UseDataGridResult
{
    const { columnIds, initialQuery, onQueryChange, query: controlledQuery } = options;
    const [ internalQuery, setInternalQuery ] = useState<DataGridQuery>(() => createDataGridQuery(initialQuery));
    const [ initialPageSize ] = useState(() => createDataGridQuery(initialQuery ?? controlledQuery).pageSize);
    const current = controlledQuery ?? internalQuery;
    const query = useMemo(() => columnIds === undefined ? current : reconcileDataGridQuery(current, columnIds), [ columnIds, current ]);
    const queryRef = useRef(query);
    useLayoutEffect((): void =>
    {
        queryRef.current = query;
    }, [ query ]);
    const commitQuery = useCallback((nextQuery: DataGridQuery): void =>
    {
        queryRef.current = nextQuery;
        if (controlledQuery === undefined)
        {
            setInternalQuery(nextQuery);
        }
        onQueryChange?.(nextQuery);
    }, [ controlledQuery, onQueryChange ]);
    const setPage = useCallback((pageNumber: number, pageSize: number): void =>
    {
        commitQuery(createDataGridQuery({ ...queryRef.current, pageNumber, pageSize }));
    }, [ commitQuery ]);
    const setGrouping = useCallback((grouping: readonly string[]): void =>
    {
        commitQuery(createDataGridQuery({ ...queryRef.current, grouping, pageNumber: 1 }));
    }, [ commitQuery ]);
    const setSearch = useCallback((search: DataGridSearchState): void =>
    {
        commitQuery(createDataGridQuery({ ...queryRef.current, pageNumber: 1, search }));
    }, [ commitQuery ]);
    const setSorting = useCallback((sorting: readonly DataGridSort[]): void =>
    {
        commitQuery(createDataGridQuery({ ...queryRef.current, pageNumber: 1, sorting }));
    }, [ commitQuery ]);
    const resetQuery = useCallback((mode?: DataGridSearchMode, grouping: readonly string[] = []): void =>
    {
        commitQuery(createDataGridQuery({ grouping, pageSize: initialPageSize, search: { columnQueries: {}, globalQuery: "", mode: mode ?? queryRef.current.search.mode } }));
    }, [ commitQuery, initialPageSize ]);

    return { query, resetQuery, setGrouping, setPage, setSearch, setSorting };
}
