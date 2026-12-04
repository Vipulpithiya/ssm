import type { ReactNode } from "react";
import type { CompiledDataGridColumn } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";

/** Supplies application-owned, localizable grid text. */
export interface DataGridLabels<TRow extends DataGridRow = DataGridRow>
{
    readonly aggregateLabel: ReactNode;

    readonly autoFitAllLabel?: string;

    readonly autoFitColumnLabel?: (column: CompiledDataGridColumn) => string;

    readonly clearGroupingLabel?: string;

    readonly clearSortLabel?: string;

    readonly collapseAllGroupsLabel?: string;

    readonly collapseRowLabel: (row: TRow) => string;

    readonly columnMenuLabel?: (column: CompiledDataGridColumn) => string;

    readonly columnSearchLabel: (column: CompiledDataGridColumn) => string;

    readonly columnSearchModeLabel: ReactNode;

    readonly columnSettingsSearchLabel?: string;

    readonly columnsLabel: ReactNode;

    readonly comfortableDensityLabel: ReactNode;

    readonly compactDensityLabel: ReactNode;

    readonly copyFocusedColumnLabel: ReactNode;

    readonly copyFocusedRowLabel: ReactNode;

    readonly copyMenuLabel: ReactNode;

    readonly copySelectedCellsLabel: ReactNode;

    readonly copySelectedRowsJsonLabel: ReactNode;

    readonly copySelectedRowsLabel: ReactNode;

    readonly deferredActionLabel?: string;

    readonly densityLabel: ReactNode;

    readonly dragColumnLabel?: (column: CompiledDataGridColumn) => string;

    readonly emailLabel?: string;

    readonly emptyDescriptionLabel?: string;

    readonly enterFullscreenLabel: ReactNode;

    readonly excelExportLabel?: string;

    readonly pdfExportLabel?: string;

    readonly exitFullscreenLabel: ReactNode;

    readonly expandAllGroupsLabel?: string;

    readonly expandRowLabel: (row: TRow) => string;

    readonly exportLabel: ReactNode;

    readonly globalSearchLabel: string;

    readonly globalSearchModeLabel: ReactNode;

    readonly gridLabel: string;

    readonly groupColumnLabel: (column: CompiledDataGridColumn) => string;

    readonly groupingEmptyLabel?: string;

    readonly groupingLabel?: string;

    readonly jsonExportLabel?: string;

    readonly moveColumnDownLabel: (column: CompiledDataGridColumn) => string;

    readonly moveColumnUpLabel: (column: CompiledDataGridColumn) => string;

    readonly noColumnsFoundLabel?: string;

    readonly paginationLabel: string;

    readonly pinColumnLabel: (column: CompiledDataGridColumn) => string;

    readonly pinEndLabel: ReactNode;

    readonly pinNoneLabel: ReactNode;

    readonly pinStartLabel: ReactNode;

    readonly refreshLabel?: string;

    readonly resetGridLabel?: string;

    readonly resetSettingsLabel: ReactNode;

    readonly resizeColumnLabel: (column: CompiledDataGridColumn) => string;

    readonly rowCountLabel: (visibleCount: number, totalCount: number) => ReactNode;

    readonly searchAggregateLabel?: string;

    readonly searchModeLabel: ReactNode;

    readonly selectAllRowsLabel: string;

    readonly selectedCellsLabel: (count: number) => ReactNode;

    readonly selectedRowsLabel: (count: number) => ReactNode;

    readonly selectRowLabel: (row: TRow) => string;

    readonly settingsLabel: string;

    readonly settingsTitle: ReactNode;

    readonly sortAscendingLabel?: string;

    readonly sortDescendingLabel?: string;

    readonly sortLabel: (column: CompiledDataGridColumn, direction: false | "asc" | "desc", sortIndex: number) => string;

    readonly standardDensityLabel: ReactNode;

    readonly stripedRowsLabel: string;

    readonly ungroupColumnLabel: (column: CompiledDataGridColumn) => string;
}

/** Supplies neutral grid defaults; consumers override only their resource-specific wording. */
export const DefaultDataGridLabels: Required<DataGridLabels> = {
    aggregateLabel: "All records",
    autoFitAllLabel: "Auto-fit columns",
    autoFitColumnLabel: (column): string => `Auto-fit ${column.displayName}`,
    clearGroupingLabel: "Clear grouping",
    clearSortLabel: "Clear sorting",
    collapseAllGroupsLabel: "Collapse all groups",
    collapseRowLabel: (): string => "Collapse group",
    columnMenuLabel: (column): string => `${column.displayName} column options`,
    columnSearchLabel: (column): string => `Search ${column.displayName}`,
    columnSearchModeLabel: "Column search",
    columnSettingsSearchLabel: "Find columns",
    columnsLabel: "Columns",
    comfortableDensityLabel: "Comfortable",
    compactDensityLabel: "Compact",
    copyFocusedColumnLabel: "Copy focused column",
    copyFocusedRowLabel: "Copy focused row",
    copyMenuLabel: "Copy",
    copySelectedCellsLabel: "Copy selected cells",
    copySelectedRowsLabel: "Copy selected rows",
    copySelectedRowsJsonLabel: "Copy selected rows as JSON",
    deferredActionLabel: "Not configured yet",
    densityLabel: "Row density",
    dragColumnLabel: (column): string => `Move ${column.displayName}`,
    emailLabel: "Email report",
    emptyDescriptionLabel: "No records found",
    enterFullscreenLabel: "Enter fullscreen",
    excelExportLabel: "Download Excel",
    pdfExportLabel: "Download PDF",
    exitFullscreenLabel: "Exit fullscreen",
    expandAllGroupsLabel: "Expand all groups",
    expandRowLabel: (): string => "Expand group",
    exportLabel: "Export",
    globalSearchLabel: "Search records",
    globalSearchModeLabel: "Global search",
    gridLabel: "Data grid",
    groupColumnLabel: (column): string => `Group by ${column.displayName}`,
    groupingEmptyLabel: "Drag column headers here to group",
    groupingLabel: "Group by",
    jsonExportLabel: "Download JSON",
    moveColumnDownLabel: (column): string => `Move ${column.displayName} down`,
    moveColumnUpLabel: (column): string => `Move ${column.displayName} up`,
    noColumnsFoundLabel: "No matching columns",
    paginationLabel: "Pages",
    pinColumnLabel: (column): string => `Pin ${column.displayName}`,
    pinEndLabel: "Pin right",
    pinNoneLabel: "Unpin",
    pinStartLabel: "Pin left",
    refreshLabel: "Refresh",
    resetGridLabel: "Reset grid",
    resetSettingsLabel: "Reset grid settings",
    resizeColumnLabel: (column): string => `Resize ${column.displayName}`,
    rowCountLabel: (visible, total): string => visible === total ? `${total.toLocaleString()} records` : `${visible.toLocaleString()} of ${total.toLocaleString()} records`,
    searchAggregateLabel: "Search results",
    searchModeLabel: "Search mode",
    selectAllRowsLabel: "Select all rows on this page",
    selectRowLabel: (): string => "Select row",
    selectedCellsLabel: (count): string => `${count.toLocaleString()} cells selected`,
    selectedRowsLabel: (count): string => `${count.toLocaleString()} rows selected`,
    settingsLabel: "Grid settings",
    settingsTitle: "Grid settings",
    sortAscendingLabel: "Sort ascending",
    sortDescendingLabel: "Sort descending",
    sortLabel: (column, direction): string => `Sort ${column.displayName} ${direction === false ? "none" : direction}`,
    standardDensityLabel: "Standard",
    stripedRowsLabel: "Striped rows",
    ungroupColumnLabel: (column): string => `Ungroup ${column.displayName}`,
};
