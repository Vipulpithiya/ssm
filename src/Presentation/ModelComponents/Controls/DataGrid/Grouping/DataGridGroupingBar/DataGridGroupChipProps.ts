import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { CompiledDataGridColumn } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { DataGridLabels } from "#platform/controls/DataGrid/Contracts/DataGridLabels.ts";

/** Configures one removable, draggable grouping level. */
export interface DataGridGroupChipProps<TRow extends DataGridRow = DataGridRow>
{
    readonly column: CompiledDataGridColumn;

    readonly index: number;

    readonly labels: Required<DataGridLabels<TRow>>;

    readonly onRemove: () => void;

    readonly onSort: () => void;

    readonly sortDirection: false | "asc" | "desc";

    readonly sortIndex: number;
}
