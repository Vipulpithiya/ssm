import { Grid, theme } from "antd";
import type { DataGridViewProps } from "./DataGridViewProps.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { DataGridContextMenu } from "#platform/controls/DataGrid/Copy/DataGridContextMenu/DataGridContextMenu.tsx";
import { DataGridDragProvider } from "#platform/controls/DataGrid/Drag/DataGridDragProvider.tsx";
import { DataGridGroupingBar } from "#platform/controls/DataGrid/Grouping/DataGridGroupingBar/DataGridGroupingBar.tsx";
import { DataGridPageAutoFitContext } from "#platform/controls/DataGrid/State/UseDataGridPageAutoFit.ts";
import { DataGridFooter } from "#platform/controls/DataGrid/Footer/DataGridFooter/DataGridFooter.tsx";
import { DataGridAggregateFooter } from "#platform/controls/DataGrid/Grouping/DataGridAggregateFooter/DataGridAggregateFooter.tsx";
import { handleDataGridKeyDown } from "#platform/controls/DataGrid/Accessibility/DataGridKeyboard.ts";
import { DataGridSettingsDrawer } from "#platform/controls/DataGrid/Settings/DataGridSettingsDrawer/DataGridSettingsDrawer.tsx";
import { DataGridToolbar } from "#platform/controls/DataGrid/Toolbar/DataGridToolbar/DataGridToolbar.tsx";
import { DataGridViewport } from "#platform/controls/DataGrid/DataGridViewport/DataGridViewport.tsx";
import { DataGridSelectionScope } from "#platform/controls/DataGrid/Selection/DataGridSelectionScope.ts";
import { DataGridSearchBox } from "#platform/controls/DataGrid/Search/DataGridSearchBox.tsx";
import { pinDataGridColumn } from "#platform/controls/DataGrid/State/DataGridPreferenceState.ts";
import { DataGridMobileList } from "#platform/controls/DataGrid/Mobile/DataGridMobileList.tsx";
const DefaultPageSizeOptions = [ 10, 25, 100 ] as const;

function getAggregateLabel(server: boolean, hasQueryTotals: boolean, clientLabel: React.ReactNode): React.ReactNode
{
    if (!server)
    {
        return clientLabel;
    }

    return hasQueryTotals ? "Query totals" : "Loaded page totals";
}


/** Composes the grid toolbar, viewport, pagination and settings from explicit state. */
export function DataGridView<TRow extends DataGridRow>(view: DataGridViewProps<TRow>): React.JSX.Element
{
    const { input: props, pending, eligibleIds, pageAutoFit, displayColumns, preferences, grouping, setPreferences, changeGrouping, containerRef, table, configuration, labels, fullscreen, fullscreenSupported, toggleFullscreen, autoFitAll, resetGrid, setSettingsOpen, searchState, dataGridQuery, hasAggregates, aggregateRows, searchAggregateRows, visibleHeaderGroups, searching, rowHeight, rows, rowCounts, viewportHeight, settingsColumns, updateConfiguration, settingsOpen, setPage, handleColumnVisibilityChange, copyActions } = view;
    const { columnQueries, commitSearch, globalQuery, setGlobalQuery } = searchState;
    const { selectionState } = view;
    const { copyDisabled, isCopyCurrent } = view;
    const { onCopyError, writeClipboardText } = props;
    const { token } = theme.useToken();
    const screens = Grid.useBreakpoint();
    const isMobile = screens.md !== true;
    const mobileList = isMobile && preferences.mobileList !== false;

    function renderToolbar(): React.JSX.Element
    {
        return (
            <DataGridToolbar
                filterContent={props.filterContent}
                copyActions={copyActions}
                hasGrouping={grouping.length > 0}
                groupingPanelVisible={props.showGroupingPanel !== false}
                labels={labels}
                mobileList={mobileList}
                onMobileListChange={isMobile ? (enabled): void =>
                {
                    setPreferences({ ...preferences, mobileList: enabled });
                } : undefined}
                fullscreenLabel={fullscreen ? labels.exitFullscreenLabel : labels.enterFullscreenLabel}
                onAutoFit={autoFitAll}
                onReset={resetGrid}
                onSettings={(): void =>
                {
                    setSettingsOpen(true);
                }}
                onRefresh={pageAutoFit.refresh}
                refreshing={props.refreshing}
                exporting={props.exporting}
                exportingFormats={props.exportingFormats}
                exportFormats={props.exportFormats}
                exportDisabled={props.exportDisabled}
                search={props.showSearch === false || configuration.searchMode !== "global" ? undefined : (
                    <DataGridSearchBox key={searchState.draftKey} ariaLabel={labels.globalSearchLabel} placeholder={labels.globalSearchLabel} onChange={setGlobalQuery} onDraftChange={searchState.recordGlobalDraft} onSearch={(searchQuery): void =>
                    {
                        commitSearch({ columnQueries, globalQuery: searchQuery, mode: "global" });
                    }} searchDelayMilliseconds={configuration.searchDelayMilliseconds} value={globalQuery} />
                )}
                table={table}
                {...(fullscreenSupported ? { onFullscreen: toggleFullscreen } : {})}
                {...(props.onExport === undefined ? {} : { onExport: (format): void =>
                {
                    const exportableIds = new Set(displayColumns.flatMap((column) => column.kind !== "action" && column.kind !== "selection" && !column.hidden ? [ column.propertyName ] : []));
                    const visibleColumnIds = [ ...table.getStartVisibleLeafColumns(), ...table.getCenterVisibleLeafColumns(), ...table.getEndVisibleLeafColumns() ].flatMap((column) => exportableIds.has(column.id) ? [ column.id ] : []);
                    props.onExport?.({ visibleColumnIds, query: dataGridQuery, selectedRowIds: selectionState.selectedRowIds,
                        selectedRows: selectionState.selectedRows, loadedRows: searchState.visibleRows }, format);
                } })}
            />
        );
    }

    return (
        <DataGridSelectionScope value={pending ? new Set<string>() : eligibleIds}>
            <DataGridPageAutoFitContext value={pageAutoFit.fit}>
                <DataGridDragProvider columns={displayColumns} preferences={preferences} grouping={grouping} onPreferencesChange={setPreferences} onGroupingChange={changeGrouping}>
                    <div ref={containerRef} data-platform-grid style={{ display: "flex", flexDirection: "column", width: "100%", minWidth: 0, maxWidth: "100%", background: token.colorBgContainer, fontFamily: token.fontFamily, border: `${token.lineWidth}px solid var(--citl-surface-border)`, borderRadius: token.borderRadiusLG, boxShadow: "var(--citl-surface-shadow)" }}>
                        {mobileList ? null : <DataGridContextMenu containerRef={containerRef} table={table} columns={props.columns} disabled={copyDisabled} isCurrent={isCopyCurrent} selectedRows={selectionState.selectedRows} formatOptions={props.formatOptions} writer={writeClipboardText} onError={onCopyError} />}
                        {renderToolbar()}
                        {props.showGroupingPanel === false ? null : <DataGridGroupingBar columns={displayColumns} grouping={grouping} labels={labels} sorting={dataGridQuery.sorting} onGroupingChange={changeGrouping} onSort={(propertyName): void =>
                        {
                            table.getColumn(propertyName)?.toggleSorting(undefined, true);
                        }} />}
                        {mobileList ? <DataGridMobileList {...view} /> : <DataGridViewport
                            collapseLabel={labels.collapseRowLabel}
                            emptyDescription={props.emptyDescription ?? labels.emptyDescriptionLabel}
                            errorActions={props.errorActions}
                            errorDescription={props.errorDescription}
                            errorTitle={props.errorTitle}
                            expandLabel={labels.expandRowLabel}
                            footer={hasAggregates ? (
                                <DataGridAggregateFooter
                                    aggregateValues={props.aggregateValues}
                                    aggregateRows={aggregateRows}
                                    searchAggregateRows={searchAggregateRows}
                                    searchLabel={labels.searchAggregateLabel}
                                    columns={props.columns}
                                    formatOptions={props.formatOptions}
                                    label={getAggregateLabel(configuration.processingMode === "server", props.aggregateValues !== undefined, labels.aggregateLabel)}
                                    pinnedBackgroundColor={token.colorBgContainer}
                                    tableColumns={[ ...table.getStartVisibleLeafColumns(), ...table.getCenterVisibleLeafColumns(), ...table.getEndVisibleLeafColumns() ]}
                                />
                            ) : null}
                            headerGroups={visibleHeaderGroups}
                            gridLabel={labels.gridLabel}
                            loading={props.loading === true || searching || pending}
                            preparing={pending}
                            loadingDescription={props.loadingDescription}
                            onKeyDown={(event, focusCell): void =>
                            {
                                if (!pending)
                                {
                                    handleDataGridKeyDown(event, table, focusCell);
                                }
                            }}
                            overscan={configuration.overscan}
                            partialDataDescription={props.partialDataDescription}
                            pinnedBackgroundColor={token.colorBgContainer}
                            rowHeight={rowHeight}
                            rows={rows}
                            selectedBackgroundColor={token.colorPrimaryBg}
                            stripedBackgroundColor={configuration.stripedRows ? token.colorFillAlter : undefined}
                            totalRowCount={rowCounts.accessibleTotalRows}
                            rowIndexOffset={rowCounts.rowIndexOffset}
                            footerRowCount={rowCounts.footerRowCount}
                            totalWidth={table.getTotalSize()}
                            viewportHeight={viewportHeight}
                        />}
                        <DataGridFooter labels={labels} onPageChange={setPage} pageSizeOptions={props.pageSizeOptions ?? DefaultPageSizeOptions} query={dataGridQuery} selectedRowCount={selectionState.selectedRowIds.length} sourceRowCount={rowCounts.sourceRowCount} table={table} totalRowCount={table.getRowCount()} visibleRowCount={rowCounts.visibleRowCount} />
                        <DataGridSettingsDrawer
                            columns={settingsColumns}
                            configuration={configuration}
                            labels={labels}
                            onColumnPin={(propertyName, position): void =>
                            {
                                setPreferences(pinDataGridColumn(preferences, propertyName, position));
                            }}
                            onColumnVisibilityChange={(propertyName, visible): void =>
                            {
                                handleColumnVisibilityChange({ ...preferences.columnVisibility, [propertyName]: visible });
                            }}
                            onChange={updateConfiguration}
                            open={settingsOpen}
                            onClose={(): void =>
                            {
                                setSettingsOpen(false);
                            }}
                            onReset={resetGrid}
                        />
                    </div>
                </DataGridDragProvider>
            </DataGridPageAutoFitContext>
        </DataGridSelectionScope>
    );
}
