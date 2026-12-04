import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridConfiguration } from "#platform/controls/DataGrid/Contracts/DataGridConfiguration.ts";
import type { CompiledDataGridColumn } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { DataGridLabels } from "#platform/controls/DataGrid/Contracts/DataGridLabels.ts";

/** Represents one configurable visible grid column. */
export interface DataGridColumnSetting
{
    /** Whether hiding the column would leave another visible column. */
    readonly canHide: boolean;

    /** Compiled column used for labels and identity. */
    readonly column: CompiledDataGridColumn;

    /** Logical pinning region. */
    readonly pinned: false | "end" | "start";

    /** Current visibility. */
    readonly visible: boolean;
}

/** Configures the technical grid-settings drawer. */
export interface DataGridSettingsDrawerProps<TRow extends DataGridRow = DataGridRow>
{
    readonly columns: readonly DataGridColumnSetting[];

    readonly configuration: DataGridConfiguration;

    readonly labels: DataGridLabels<TRow>;

    readonly onChange: (configuration: DataGridConfiguration) => void;

    readonly onClose: () => void;

    readonly onColumnPin: (propertyName: string, position: false | "end" | "start") => void;

    readonly onColumnVisibilityChange: (propertyName: string, visible: boolean) => void;

    readonly onReset: () => void;

    readonly open: boolean;
}
