import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { CompiledDataGridColumn } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { DataGridCellRenderer } from "#platform/controls/DataGrid/Contracts/DataGridCellRenderer.ts";
import type { CreateDataGridColumnsOptions } from "./CreateDataGridColumnsProps.ts";
import type { DataGridActionColumn } from "./DataGridActionColumn.ts";

/** Holds current render inputs separately from stable TanStack component identities. */
export interface DataGridColumnMeta<TRow extends DataGridRow = DataGridRow>
{
    readonly actionColumns?: readonly DataGridActionColumn<TRow>[];

    readonly column: CompiledDataGridColumn;

    readonly layoutIndex: number;

    readonly minimumWidth: number;

    readonly options: CreateDataGridColumnsOptions<TRow>;

    readonly renderer?: DataGridCellRenderer<TRow>;
}
