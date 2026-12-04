import { useCallback, useContext, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CompiledDataGridColumn, DataGridFormatOptions } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { DataGridConfiguration, DataGridSearchMode } from "#platform/controls/DataGrid/Contracts/DataGridConfiguration.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { hasDataGridSearch, type DataGridSearchState } from "#platform/controls/DataGrid/Contracts/DataGridQuery.ts";
import { createSearchTokens } from "#platform/shared/Search/SearchEngine.ts";
import { PlatformGridSettingsContext } from "#platform/controls/DataGrid/Settings/Global/PlatformGridSettingsContext.ts";
import { createDataGridSearchDocuments, filterDataGridRows, type IndexedDataGridRow } from "./DataGridSearchIndex.ts";
import { useDataGridSearchIndex } from "./UseDataGridSearchIndex.ts";
import { useDataGridWorkerSearch } from "./UseDataGridWorkerSearch.ts";

/** Configures shared client/server grid search coordination. */
export interface UseDataGridSearchOptions<TRow extends DataGridRow = DataGridRow>
{
    readonly columns: readonly CompiledDataGridColumn[];

    readonly configuration: DataGridConfiguration;

    readonly formatOptions?: DataGridFormatOptions | undefined;

    readonly initialSearch: DataGridSearchState;

    readonly onSearchChange?: ((search: DataGridSearchState) => void) | undefined;

    readonly rows: readonly TRow[];

    readonly setSearch: (search: DataGridSearchState) => void;
}

/** Exposes draft inputs, committed tokens and filtered client rows. */
export interface UseDataGridSearchResult<TRow extends DataGridRow = DataGridRow>
{
    /** Remounts draft inputs only when an explicit search reset invalidates queued callbacks. */
    readonly draftKey: number;

    readonly readGlobalDraft: () => string;

    readonly recordGlobalDraft: (query: string) => void;

    readonly columnQueries: Readonly<Record<string, string>>;

    readonly commitSearch: (search: DataGridSearchState) => void;

    readonly globalQuery: string;

    readonly onColumnSearch: (propertyName: string, query: string) => void;

    readonly onColumnSearchChange: (propertyName: string, query: string) => void;

    /** Clears drafts and invalidates queued callbacks before the caller atomically resets its query. */
    readonly resetSearch: (mode: DataGridSearchMode) => void;

    readonly searching: boolean;

    readonly searchTokens: Readonly<Record<string, readonly string[]>>;

    readonly setGlobalQuery: (query: string) => void;

    readonly visibleRows: readonly TRow[];
}

function rowsFromIndexes<TRow extends DataGridRow = DataGridRow>(index: readonly IndexedDataGridRow<TRow>[], indexes: Uint32Array): readonly TRow[]
{
    const rows: TRow[] = [];
    for (const rowIndex of indexes)
    {
        const row = index[rowIndex]?.row;
        if (row !== undefined)
        {
            rows.push(row);
        }
    }

    return rows;
}

/** Coordinates debounced drafts and worker-backed committed client filtering. */
export function useDataGridSearch<TRow extends DataGridRow = DataGridRow>(options: UseDataGridSearchOptions<TRow>): UseDataGridSearchResult<TRow>
{
    const { columns, configuration, formatOptions, initialSearch, onSearchChange, rows, setSearch } = options;
    const sharedStore = useContext(PlatformGridSettingsContext);
    const [ globalQuery, setGlobalDraft ] = useState(initialSearch.globalQuery);
    const globalDraft = useRef(initialSearch.globalQuery);
    const [ columnQueries, setColumnDrafts ] = useState<Readonly<Record<string, string>>>(initialSearch.columnQueries);
    const [ searchVersion, setSearchVersion ] = useState(0);
    const generation = useRef(0);
    const appliedMode = useRef(initialSearch.mode);
    useLayoutEffect((): void =>
    {
        appliedMode.current = initialSearch.mode;
    }, [ initialSearch.mode ]);
    const setGlobalQuery = useCallback((query: string): void =>
    {
        if (generation.current === searchVersion)
        {
            globalDraft.current = query;
            setGlobalDraft(query);
        }
    }, [ searchVersion ]);
    const readGlobalDraft = useCallback((): string => globalDraft.current, []);
    const recordGlobalDraft = useCallback((query: string): void =>
    {
        if (generation.current === searchVersion)
        {
            globalDraft.current = query;
        }
    }, [ searchVersion ]);
    const deferredSearch = useDeferredValue(initialSearch);
    const searchTokens = useMemo<Readonly<Record<string, readonly string[]>>>(() =>
    {
        const result: Record<string, readonly string[]> = {};
        if (deferredSearch.mode === "global")
        {
            const tokens = createSearchTokens(deferredSearch.globalQuery);
            for (const column of columns)
            {
                if (column.searchable)
                {
                    result[column.propertyName] = tokens;
                }
            }

            return result;
        }
        for (const column of columns)
        {
            result[column.propertyName] = createSearchTokens(deferredSearch.columnQueries[column.propertyName] ?? "");
        }

        return result;
    }, [ columns, deferredSearch ]);
    const clientSearchActive = configuration.processingMode === "client" && hasDataGridSearch(deferredSearch);
    const { index: searchIndex, pending: preparingIndex } = useDataGridSearchIndex(rows, columns, formatOptions, clientSearchActive);
    const workerEnabled = clientSearchActive && !preparingIndex && rows.length >= configuration.workerSearchThreshold;
    const searchDocuments = useMemo(() => workerEnabled ? createDataGridSearchDocuments(searchIndex) : [], [ searchIndex, workerEnabled ]);
    const workerSearch = useDataGridWorkerSearch(searchDocuments, deferredSearch, workerEnabled);
    const visibleRows = useMemo(() =>
    {
        if (!clientSearchActive || preparingIndex)
        {
            return rows;
        }
        if (workerEnabled && workerSearch.supported)
        {
            return workerSearch.indexes === null ? rows : rowsFromIndexes(searchIndex, workerSearch.indexes);
        }

        return filterDataGridRows(searchIndex, deferredSearch);
    }, [ clientSearchActive, deferredSearch, preparingIndex, rows, searchIndex, workerEnabled, workerSearch.indexes, workerSearch.supported ]);
    const commitSearch = useCallback((search: DataGridSearchState): void =>
    {
        if (generation.current !== searchVersion)
        {
            return;
        }
        appliedMode.current = search.mode;
        setGlobalDraft(globalDraft.current);
        setSearch(search);
        onSearchChange?.(search);
    }, [ onSearchChange, searchVersion, setSearch ]);
    const resetSearch = useCallback((mode: DataGridSearchMode): void =>
    {
        generation.current += 1;
        appliedMode.current = mode;
        setSearchVersion(generation.current);
        globalDraft.current = "";
        setGlobalDraft("");
        setColumnDrafts({});
        onSearchChange?.({ columnQueries: {}, globalQuery: "", mode });
    }, [ onSearchChange ]);
    useEffect(() =>
    {
        return sharedStore?.watchSearchMode((mode): void =>
        {
            if (mode !== appliedMode.current)
            {
                appliedMode.current = mode;
                commitSearch({ columnQueries, globalQuery: globalDraft.current, mode });
            }
        });
    }, [ columnQueries, commitSearch, sharedStore ]);
    const onColumnSearchChange = useCallback((propertyName: string, query: string): void =>
    {
        if (generation.current === searchVersion)
        {
            setColumnDrafts((current) => ({ ...current, [propertyName]: query }));
        }
    }, [ searchVersion ]);
    const onColumnSearch = useCallback((propertyName: string, query: string): void =>
    {
        if (generation.current !== searchVersion)
        {
            return;
        }
        const nextColumnQueries = { ...columnQueries, [propertyName]: query };
        commitSearch({ columnQueries: nextColumnQueries, globalQuery, mode: "column" });
    }, [ columnQueries, commitSearch, globalQuery, searchVersion ]);

    return { columnQueries, commitSearch, draftKey: searchVersion, globalQuery, readGlobalDraft, recordGlobalDraft, onColumnSearch, onColumnSearchChange, resetSearch, searchTokens, searching: preparingIndex || workerSearch.searching || deferredSearch !== initialSearch, setGlobalQuery, visibleRows };
}
