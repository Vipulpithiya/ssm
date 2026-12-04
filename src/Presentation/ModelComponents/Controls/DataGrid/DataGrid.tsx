import { ConfigProvider, theme } from "antd";
import type { ExpandedState } from "@tanstack/react-table";
import { useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import { normalizeDataGridColumns } from "#platform/controls/DataGrid/Columns/NormalizeDataGridColumns.ts";
import { createDataGridColumns } from "#platform/controls/DataGrid/Columns/CreateDataGridColumns.tsx";
import { createDataGridCopyActions } from "#platform/controls/DataGrid/Copy/CreateDataGridCopyActions.ts";
import { createDataGridConfiguration, DefaultDataGridConfiguration } from "#platform/controls/DataGrid/Contracts/DataGridConfiguration.ts";
import { DefaultDataGridLabels } from "#platform/controls/DataGrid/Contracts/DataGridLabels.ts";
import { useDataGridPageAutoFit } from "#platform/controls/DataGrid/State/UseDataGridPageAutoFit.ts";
import { useDataGridTables } from "#platform/controls/DataGrid/State/UseDataGridTables.ts";
import { collectDataGridLeafRows } from "#platform/controls/DataGrid/Grouping/AggregateMasterRows.ts";
import { hasDataGridSearch } from "#platform/controls/DataGrid/Contracts/DataGridQuery.ts";
import { createDataGridDefinitionPreferences, createDataGridColumnIds, createDataGridColumnSettings, withDataGridTechnicalColumns } from "#platform/controls/DataGrid/State/DataGridPreferenceState.ts";
import { useDataGridConfigurationChanges } from "#platform/controls/DataGrid/State/UseDataGridConfigurationChanges.ts";
import { useDataGridColumnSizing } from "#platform/controls/DataGrid/State/UseDataGridColumnSizing.ts";
import { useDataGrid } from "#platform/controls/DataGrid/State/UseDataGrid.ts";
import { useDataGridFullscreen } from "#platform/controls/DataGrid/State/UseDataGridFullscreen.ts";
import { useDataGridPreferences } from "#platform/controls/DataGrid/Persistence/UseDataGridPreferences.ts";
import { useDataGridRowSelection } from "#platform/controls/DataGrid/Selection/UseDataGridRowSelection.ts";
import { useDataGridSearch } from "#platform/controls/DataGrid/Search/UseDataGridSearch.ts";
import type { DataGridProps } from "./DataGridProps.ts";
import { DataGridView } from "./DataGridView.tsx";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { createDataGridInitialQuery, countDataGridRows, createDataGridRowCounts } from "./DataGridInput.ts";
const RowHeights = { comfortable: 48, compact: 32, standard: 40 } as const;
/** Renders a responsive virtual grid with client or server query processing. */
export function DataGrid<TRow extends DataGridRow = DataGridRow>(props: DataGridProps<TRow>): React.JSX.Element
{
    const { getRowKey, onConfigurationChange, onCopyError, onSearchChange, writeClipboardText } = props;
    const labels = useMemo(() => ({ ...DefaultDataGridLabels, ...props.labels }), [ props.labels ]);
    const baseConfiguration = props.configuration ?? DefaultDataGridConfiguration;
    const displayColumns = useMemo(() => normalizeDataGridColumns(props.columns), [ props.columns ]);
    const columnIds = useMemo(() => createDataGridColumnIds(displayColumns), [ displayColumns ]);
    const definitionDefaults = useMemo(() => createDataGridDefinitionPreferences(displayColumns, baseConfiguration), [ displayColumns, baseConfiguration ]);
    const groupableColumnIds = useMemo(() => displayColumns.flatMap((column) => column.groupable ? [ column.propertyName ] : []), [ displayColumns ]);
    const preferenceState = useDataGridPreferences({
        groupableColumnIds,
        definitionDefaults,
        columnIds,
        configuration: baseConfiguration,
        onChange: props.onPreferencesChange,
        storage: props.preferenceStorage,
    });
    const { preferences: storedPreferences, resetPreferences, setPreferences, settingsAreShared } = preferenceState;
    const preferences = useMemo(() => withDataGridTechnicalColumns(storedPreferences, displayColumns), [ storedPreferences, displayColumns ]);
    const configuration = useMemo(() => createDataGridConfiguration({ ...baseConfiguration, density: preferences.density, searchMode: preferences.searchMode, stripedRows: preferences.stripedRows }), [ baseConfiguration, preferences.density, preferences.searchMode, preferences.stripedRows ]);
    const [ initialQuery ] = useState(() => createDataGridInitialQuery(props, configuration, settingsAreShared, preferences.grouping));
    const gridState = useDataGrid({ columnIds, initialQuery, onQueryChange: props.onQueryChange });
    const { query: dataGridQuery, setGrouping, setPage, setSearch, setSorting } = gridState;
    const [ settingsOpen, setSettingsOpen ] = useState(false);
    const [ expanded, setExpanded ] = useState<ExpandedState>({});
    const changeGrouping = useCallback((next: readonly string[]): void =>
    {
        setExpanded({});
        setPreferences({ ...preferences, grouping: next });
        setGrouping(next);
    }, [ preferences, setGrouping, setPreferences ]);
    const { direction } = useContext(ConfigProvider.ConfigContext);
    const { token } = theme.useToken();
    const { containerRef, fullscreen, supported: fullscreenSupported, toggleFullscreen } = useDataGridFullscreen({ onError: props.onFullscreenError });
    const searchableColumns = useMemo(() => props.columns.filter((column) => preferences.columnVisibility[column.propertyName] !== false), [ preferences.columnVisibility, props.columns ]);
    const searchState = useDataGridSearch({ columns: searchableColumns, configuration, formatOptions: props.formatOptions, initialSearch: dataGridQuery.search, onSearchChange, rows: props.rows, setSearch });
    const { columnQueries, commitSearch, globalQuery, onColumnSearch: handleColumnSearch, onColumnSearchChange: handleColumnSearchChange, searching, searchTokens, visibleRows } = searchState;
    const columns = useMemo(() => createDataGridColumns({
        actionRegistry: props.actionRegistry,
        cellRenderers: props.cellRenderers,
        columnQueries,
        columns: props.columns,
        configuration,
        formatOptions: props.formatOptions,
        labels,
        font: `${token.fontWeightStrong} ${token.fontSize}px ${token.fontFamily}`,
        onColumnSearch: handleColumnSearch,
        onColumnSearchChange: handleColumnSearchChange,
        rows: visibleRows,
        searchTokens,
        sortCount: dataGridQuery.sorting.length,
    }), [ columnQueries, configuration, dataGridQuery.sorting.length, handleColumnSearch, handleColumnSearchChange, props.actionRegistry, props.cellRenderers, props.columns, props.formatOptions, labels, visibleRows, searchTokens, token.fontSize, token.fontFamily, token.fontWeightStrong ]);
    const selectionState = useDataGridRowSelection({
        getRowKey,
        getSubRows: props.getSubRows,
        initialSelectedRowIds: props.initialSelectedRowIds,
        onChange: props.onSelectionChange,
        rows: props.rows,
        selectedRowIds: props.selectedRowIds,
    });
    const totalRowCount = countDataGridRows(props, visibleRows.length, configuration.processingMode);
    const hasAggregates = props.columns.some((column) => column.aggregate && preferences.columnVisibility[column.propertyName] !== false);
    const rowCounts = createDataGridRowCounts(props, dataGridQuery, totalRowCount, visibleRows.length, configuration.processingMode === "server", hasAggregates);
    const { table, dataset, eligibleIds, grouping, handleColumnVisibilityChange } = useDataGridTables({ props, configuration, preferences, displayColumns, visibleRows, dataGridQuery, expanded, setExpanded, selectionState, direction, columns, totalRowCount, changeGrouping, setPage, setSorting, setPreferences, searchState });
    const hasSearchTotals = configuration.processingMode === "client" && hasDataGridSearch(dataGridQuery.search);
    const aggregateRows = useMemo(() => hasAggregates ? collectDataGridLeafRows(props.rows, props.getSubRows) : [], [ hasAggregates, props.rows, props.getSubRows ]);
    const searchAggregateRows = useMemo(() => hasAggregates && hasSearchTotals ? collectDataGridLeafRows(visibleRows, props.getSubRows) : undefined, [ hasAggregates, hasSearchTotals, visibleRows, props.getSubRows ]);
    const headerGroups = table.getHeaderGroups();
    const visibleHeaderGroups = useMemo(() => headerGroups.filter((group) => group.headers.length > 0), [ headerGroups ]);
    const applySizes = useDataGridColumnSizing(table, preferences, setPreferences, containerRef);
    const pageAutoFit = useDataGridPageAutoFit({ table, props, query: dataGridQuery, preferences, searching: searching || dataset.pending, font: `${token.fontSize}px ${token.fontFamily}`, headerFont: `${token.fontWeightStrong} ${token.fontSize}px ${token.fontFamily}`, server: configuration.processingMode === "server", containerRef, applySizes, setPreferences, setPage });
    const rows = table.getVisibleLeafColumns().length === 0 ? table.getRowModel().rows.filter((row) => row.getIsGrouped()) : table.getRowModel().rows;
    const rowHeight = RowHeights[configuration.density];
    const viewportHeight = props.height;
    const settingsColumns = useMemo(() => createDataGridColumnSettings(displayColumns, preferences), [ preferences, displayColumns ]);
    const resetTableState = useCallback((): void =>
    {
        table.resetExpanded(true);
        table.resetRowSelection(true);
        table.resetCellSelection(true);
    }, [ table ]);
    const { updateConfiguration, resetGridPreferences } = useDataGridConfigurationChanges({ baseConfiguration, columnQueries, commitSearch, globalQuery, readGlobalDraft: searchState.readGlobalDraft, onConfigurationChange, preferences, resetPreferences, setPreferences, settingsAreShared, resetTableState, resetQuery: (mode) =>
    {
        gridState.resetQuery(mode, definitionDefaults.grouping);
    }, resetSearch: searchState.resetSearch });
    const copyDisabled = dataset.pending || searching;
    const copyScope = useMemo(() => ({ rows: props.rows, columns: props.columns, query: dataGridQuery }), [ props.rows, props.columns, dataGridQuery ]);
    const committedCopyScope = useRef({ scope: copyScope, disabled: copyDisabled });
    useLayoutEffect((): void =>
    {
        committedCopyScope.current = { scope: copyScope, disabled: copyDisabled };
    }, [ copyScope, copyDisabled ]);
    const isCopyCurrent = useCallback((): boolean => committedCopyScope.current.scope === copyScope && !committedCopyScope.current.disabled, [ copyScope ]);
    const copyActions = useCallback(() => createDataGridCopyActions({ columns: props.columns, disabled: copyDisabled, isCurrent: isCopyCurrent, copyFocusedColumnLabel: labels.copyFocusedColumnLabel, copyFocusedRowLabel: labels.copyFocusedRowLabel, copySelectedCellsLabel: labels.copySelectedCellsLabel, copySelectedRowsJsonLabel: labels.copySelectedRowsJsonLabel, copySelectedRowsLabel: labels.copySelectedRowsLabel, formatOptions: props.formatOptions, onError: onCopyError, selectedRows: selectionState.selectedRows, table, writer: writeClipboardText }), [ copyDisabled, isCopyCurrent, onCopyError, props.columns, props.formatOptions, labels, selectionState.selectedRows, table, writeClipboardText ]);
    const resetGrid = (): void =>
    {
        pageAutoFit.reset();
        resetGridPreferences();
    };
    const autoFitAll = (): void =>
    {
        pageAutoFit.fit();
    };

    return <DataGridView input={props} pending={dataset.pending} selectionState={selectionState} copyDisabled={copyDisabled} isCopyCurrent={isCopyCurrent}
        eligibleIds={eligibleIds}
        pageAutoFit={pageAutoFit}
        displayColumns={displayColumns}
        preferences={preferences}
        grouping={grouping}
        setPreferences={setPreferences}
        changeGrouping={changeGrouping}
        containerRef={containerRef}
        table={table}
        configuration={configuration}
        labels={labels}
        fullscreen={fullscreen}
        fullscreenSupported={fullscreenSupported}
        toggleFullscreen={toggleFullscreen}
        autoFitAll={autoFitAll}
        resetGrid={resetGrid}
        setSettingsOpen={setSettingsOpen}
        searchState={searchState}
        dataGridQuery={dataGridQuery}
        hasAggregates={hasAggregates}
        aggregateRows={aggregateRows}
        searchAggregateRows={searchAggregateRows}
        visibleHeaderGroups={visibleHeaderGroups}
        searching={searching}
        rowHeight={rowHeight}
        rows={rows}
        rowCounts={rowCounts}
        viewportHeight={viewportHeight}
        settingsColumns={settingsColumns}
        updateConfiguration={updateConfiguration}
        settingsOpen={settingsOpen}
        setPage={setPage}
        handleColumnVisibilityChange={handleColumnVisibilityChange}
        copyActions={copyActions} />;
}
