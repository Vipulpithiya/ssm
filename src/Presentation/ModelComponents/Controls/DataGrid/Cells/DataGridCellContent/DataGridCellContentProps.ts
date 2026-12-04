import type { DataGridActionRegistry } from "#platform/controls/DataGrid/Contracts/DataGridActionRegistry.ts";
import type { DataGridCellRenderer } from "#platform/controls/DataGrid/Contracts/DataGridCellRenderer.ts";
import type { CompiledDataGridColumn, DataGridFormatOptions } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";

/** Configures one compiled grid cell. */
export interface DataGridCellContentProps<TRow extends DataGridRow = DataGridRow>
{
    readonly actionRegistry?: DataGridActionRegistry<TRow>;

    readonly column: CompiledDataGridColumn;

    readonly formatOptions?: DataGridFormatOptions;

    readonly renderer?: DataGridCellRenderer<TRow>;

    readonly row: TRow;

    /** Stable row identity used only when an action column does not supply its own identifier. */
    readonly rowId?: string;

    readonly rowIndex: number;

    readonly searchTokens?: readonly string[];

    readonly value: unknown;

    /** Allows complete values to wrap in mobile lists and row details. */
    readonly wrap?: boolean;

    /** Enlarges standard row actions and omits hover-only popups for touch presentation. */
    readonly touchTarget?: boolean;
}
