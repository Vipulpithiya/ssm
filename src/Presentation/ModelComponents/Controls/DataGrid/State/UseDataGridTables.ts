import { useTable, type Table, type TableOptions, type ExpandedState, type ColumnOrderState, type ColumnPinningState, type ColumnVisibilityState, type GroupingState, type PaginationState, type SortingState, type Updater, type ColumnDef } from "@tanstack/react-table";
import { useCallback, useLayoutEffect, useMemo, type Dispatch, type SetStateAction } from "react";
import type { DataGridProps } from "#platform/controls/DataGrid/DataGridProps.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridConfiguration, DataGridPreferences } from "#platform/controls/DataGrid/Contracts/DataGridConfiguration.ts";
import type { DataGridQuery, DataGridSort } from "#platform/controls/DataGrid/Contracts/DataGridQuery.ts";
import type { CompiledDataGridColumn } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { UseDataGridRowSelectionResult } from "#platform/controls/DataGrid/Selection/UseDataGridRowSelection.ts";
import type { UseDataGridSearchResult } from "#platform/controls/DataGrid/Search/UseDataGridSearch.ts";
import { createDataGridProcessingColumns } from "#platform/controls/DataGrid/Columns/CreateDataGridColumns.tsx";
import { createDataGridProcessingOptions } from "#platform/controls/DataGrid/DataGridInput.ts";
import { createDataGridFeatures, type DataGridFeatures } from "./DataGridFeatures.ts";
import { resolveTableGrouping, resolveTablePagination, resolveTableSorting, toTableGrouping, toTablePagination, toTableSorting } from "./DataGridTableState.ts";
import { toTableColumnPinning, withColumnOrder, withColumnPinning, withColumnVisibility } from "./DataGridPreferenceState.ts";
import { useDataGridDataset } from "./UseDataGridDataset.ts";

interface DataGridTableOptions<TRow extends DataGridRow>
{
    readonly props: DataGridProps<TRow>;

    readonly configuration: DataGridConfiguration;

    readonly preferences: DataGridPreferences;

    readonly displayColumns: readonly CompiledDataGridColumn[];

    readonly visibleRows: readonly TRow[];

    readonly dataGridQuery: DataGridQuery;

    readonly expanded: ExpandedState;

    readonly setExpanded: Dispatch<SetStateAction<ExpandedState>>;

    readonly selectionState: UseDataGridRowSelectionResult<TRow>;

    readonly direction: "ltr" | "rtl" | undefined;

    readonly columns: readonly ColumnDef<DataGridFeatures<TRow>, TRow>[];

    readonly totalRowCount: number;

    readonly changeGrouping: (grouping: readonly string[]) => void;

    readonly setPage: (pageNumber: number, pageSize: number) => void;

    readonly setSorting: (sorting: readonly DataGridSort[]) => void;

    readonly setPreferences: (preferences: DataGridPreferences) => void;

    readonly searchState: UseDataGridSearchResult<TRow>;
}

interface DataGridTableResult<TRow extends DataGridRow>
{
    readonly table: Table<DataGridFeatures<TRow>, TRow>;

    readonly dataset: ReturnType<typeof useDataGridDataset<TRow>>;

    readonly eligibleIds: ReadonlySet<string> | null;

    readonly grouping: GroupingState;

    readonly handleColumnVisibilityChange: (updater: Updater<ColumnVisibilityState>) => void;
}

/** Owns complete-data processing and its bounded page table with one selection/query scope. */
export function useDataGridTables<TRow extends DataGridRow>(options: DataGridTableOptions<TRow>): DataGridTableResult<TRow>
{
    const { props, configuration, preferences, displayColumns, visibleRows, dataGridQuery, expanded, setExpanded, selectionState, direction, columns, totalRowCount, changeGrouping, setPage, setSorting, setPreferences, searchState } = options;
    const { getRowKey, getSubRows, isRowSelectable } = props;
    const { columnQueries, commitSearch, onColumnSearchChange: handleColumnSearchChange } = searchState;
    const getRowId = useCallback((row: TRow, rowIndex: number): string => getRowKey(row, rowIndex), [ getRowKey ]);
    const grouping = useMemo(() => toTableGrouping(dataGridQuery.grouping), [ dataGridQuery.grouping ]);
    const pagination = useMemo(() => toTablePagination(dataGridQuery), [ dataGridQuery ]);
    const sorting = useMemo(() => toTableSorting(dataGridQuery.sorting), [ dataGridQuery.sorting ]);
    const handlePaginationChange = useCallback((updater: Updater<PaginationState>): void =>
    {
        const next = resolveTablePagination(updater, pagination);
        setPage(next.pageNumber, next.pageSize);
    }, [ pagination, setPage ]);
    const handleGroupingChange = useCallback((updater: Updater<GroupingState>): void =>
    {
        changeGrouping(resolveTableGrouping(updater, grouping));
    }, [ changeGrouping, grouping ]);
    const handleSortingChange = useCallback((updater: Updater<SortingState>): void =>
    {
        setSorting(resolveTableSorting(updater, sorting));
    }, [ setSorting, sorting ]);
    const columnOrder = useMemo<ColumnOrderState>(() => [ ...preferences.columnOrder ], [ preferences.columnOrder ]);
    const columnPinning = useMemo<ColumnPinningState>(() => toTableColumnPinning({ pinnedLeft: preferences.pinnedLeft, pinnedRight: preferences.pinnedRight }), [ preferences.pinnedLeft, preferences.pinnedRight ]);
    const columnVisibility = useMemo<ColumnVisibilityState>(() =>
    {
        const visibility = { ...preferences.columnVisibility };
        for (const column of displayColumns)
        {
            if (column.kind === "selection" && visibleRows.length === 0)
            {
                visibility[column.propertyName] = false;
            }
        }

        return visibility;
    }, [ displayColumns, preferences.columnVisibility, visibleRows.length ]);
    const handleColumnOrderChange = useCallback((updater: Updater<ColumnOrderState>): void =>
    {
        setPreferences(withColumnOrder(preferences, updater));
    }, [ preferences, setPreferences ]);
    const handleColumnPinningChange = useCallback((updater: Updater<ColumnPinningState>): void =>
    {
        setPreferences(withColumnPinning(preferences, updater));
    }, [ preferences, setPreferences ]);
    const handleColumnVisibilityChange = useCallback((updater: Updater<ColumnVisibilityState>): void =>
    {
        const next = withColumnVisibility(preferences, updater);
        setPreferences(next);
        for (const propertyName of Object.keys(columnQueries))
        {
            if (next.columnVisibility[propertyName] === false)
            {
                handleColumnSearchChange(propertyName, "");
            }
        }
        const remainingQueries = Object.fromEntries(Object.entries(dataGridQuery.search.columnQueries).filter(([ id ]) => next.columnVisibility[id] !== false));
        if (Object.keys(remainingQueries).length !== Object.keys(dataGridQuery.search.columnQueries).length)
        {
            commitSearch({ ...dataGridQuery.search, columnQueries: remainingQueries });
        }
    }, [ columnQueries, commitSearch, dataGridQuery.search, handleColumnSearchChange, preferences, setPreferences ]);
    const features = useMemo(() => createDataGridFeatures<TRow>(true), []);
    const datasetFeatures = useMemo(() => createDataGridFeatures<TRow>(), []);
    const processingOptions = useMemo(() => createDataGridProcessingOptions({ getSubRows, isRowSelectable }, configuration.processingMode === "server", totalRowCount), [ getSubRows, isRowSelectable, configuration.processingMode, totalRowCount ]);
    const datasetColumns = useMemo(() => createDataGridProcessingColumns<TRow>(props.columns), [ props.columns ]);
    const datasetOptions = useMemo<TableOptions<DataGridFeatures<TRow>, TRow>>(() => ({
        ...processingOptions,
        autoResetAll: false,
        columns: datasetColumns,
        data: visibleRows,
        features: datasetFeatures,
        getRowId,
        groupedColumnMode: false,
        manualPagination: true,
        onExpandedChange: setExpanded,
        state: { expanded, grouping, sorting, columnOrder, columnPinning, columnVisibility },
    }), [ processingOptions, datasetColumns, visibleRows, datasetFeatures, getRowId, expanded, setExpanded, grouping, sorting, columnOrder, columnPinning, columnVisibility ]);
    const dataset = useDataGridDataset(datasetOptions, configuration.processingMode === "server");
    const datasetTable = dataset.table;
    useLayoutEffect((): void =>
    {
        datasetTable.setRowSelection(selectionState.rowSelection);
    }, [ datasetTable, selectionState.rowSelection ]);
    const presentation = useMemo(() =>
    {
        const processedRows = dataset.page?.rows ?? [];
        const start = pagination.pageIndex * pagination.pageSize;
        const pageRows = configuration.processingMode === "server" ? processedRows : processedRows.slice(start, start + pagination.pageSize);
        const metadata = { pageRows, groupRows: dataset.page?.groupRows ?? [], ...(dataset.page === null ? {} : { dataset: dataset.table }) };

        return { data: pageRows.map((row) => row.original), metadata, rowCount: dataset.page?.rowCount ?? 0, eligibleIds: dataset.page?.eligibleIds ?? null };
    }, [ configuration.processingMode, dataset.page, dataset.table, pagination.pageIndex, pagination.pageSize ]);
    const table = useTable({
        enableRowSelection: (row): boolean => row.getCanSelect(),
        getRowCanExpand: (row): boolean => row.getCanExpand(),
        manualExpanding: true,
        manualGrouping: true,
        manualPagination: true,
        manualSorting: true,
        rowCount: dataset.page?.rowCount ?? totalRowCount,
        meta: presentation.metadata,
        atoms: { cellSelection: dataset.table.baseAtoms.cellSelection },
        autoResetCellSelection: true,
        autoResetPageIndex: false,
        columnResizeDirection: direction === "rtl" ? "rtl" : "ltr",
        columnResizeMode: "onChange",
        columns,
        data: presentation.data,
        enableColumnPinning: true,
        enableColumnResizing: true,
        enableCellRangeSelection: true,
        enableCellSelection: true,
        enableCellSelectionDrag: true,
        enableHiding: true,
        enableMultiSort: true,
        enableRowRangeSelection: true,
        enableSubRowSelection: false,
        enableSortingRemoval: true,
        features,
        getRowId,
        initialState: { columnSizing: { ...preferences.columnSizes } },
        groupedColumnMode: false,
        onColumnOrderChange: handleColumnOrderChange,
        onColumnPinningChange: handleColumnPinningChange,
        onColumnVisibilityChange: handleColumnVisibilityChange,
        onExpandedChange: setExpanded,
        onGroupingChange: handleGroupingChange,
        onPaginationChange: handlePaginationChange,
        onRowSelectionChange: (updater): void =>
        {
            datasetTable.resetCellSelection(true);
            selectionState.onRowSelectionChange(updater);
        },
        onSortingChange: handleSortingChange,
        sortDescFirst: false,
        state: { expanded, columnOrder, columnPinning, columnVisibility, grouping, pagination, rowSelection: selectionState.rowSelection, sorting },
    }, (state) => ({
        columnOrder: state.columnOrder,
        columnPinning: state.columnPinning,
        columnVisibility: state.columnVisibility,
        grouping: state.grouping,
        expanded: state.expanded,
    }));

    return { table, dataset, eligibleIds: presentation.eligibleIds, grouping, handleColumnVisibilityChange };
}
