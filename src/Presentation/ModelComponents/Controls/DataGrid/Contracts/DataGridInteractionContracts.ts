import type { DataGridQuery } from "#platform/controls/DataGrid/Contracts/DataGridQuery.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";

/** Selects an explicitly connected grid download format. */
export type DataGridExportFormat = "excel" | "pdf" | "csv";

/** Describes the current export intent without choosing a file format or engine. */
export interface DataGridExportContext<TRow extends DataGridRow = DataGridRow>
{
    /** Actual ordered visible data-column IDs; supplied by the built-in grid. */
    readonly visibleColumnIds?: readonly string[];

    /** Current provider-neutral query for server-wide export. */
    readonly query: DataGridQuery;

    /** Stable selected identifiers, including unloaded server-page rows. */
    readonly selectedRowIds: readonly string[];

    /** Currently loaded selected rows. */
    readonly selectedRows: readonly TRow[];

    /** Loaded records matching the current search, across local pages. */
    readonly loadedRows?: readonly TRow[];
}

/** Reports stable selection identifiers and currently loaded selected rows. */
export interface DataGridSelectionChange<TRow extends DataGridRow = DataGridRow>
{
    /** Stable selected identifiers, including unloaded server-page rows. */
    readonly selectedRowIds: readonly string[];

    /** Currently loaded selected rows. */
    readonly selectedRows: readonly TRow[];
}
