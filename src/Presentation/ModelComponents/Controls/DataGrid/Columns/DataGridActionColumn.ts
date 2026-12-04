import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridCellRenderer } from "#platform/controls/DataGrid/Contracts/DataGridCellRenderer.ts";
import type { CompiledDataGridColumn } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";

/** Preserves one original action's metadata and optional renderer inside the merged column. */
export interface DataGridActionColumn<TRow extends DataGridRow = DataGridRow>
{
    readonly column: CompiledDataGridColumn;

    readonly renderer?: DataGridCellRenderer<TRow>;
}
