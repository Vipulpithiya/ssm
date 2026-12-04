import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { CompiledDataGridColumn } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { DataGridLabels } from "#platform/controls/DataGrid/Contracts/DataGridLabels.ts";
import type { DataGridSort } from "#platform/controls/DataGrid/Contracts/DataGridQuery.ts";

/** Configures the ordered, server-neutral grouping drop zone and keyboard controls. */
export interface DataGridGroupingBarProps<TRow extends DataGridRow = DataGridRow>
{
    readonly columns: readonly CompiledDataGridColumn[];

    readonly grouping: readonly string[];

    readonly labels: DataGridLabels<TRow>;

    readonly onGroupingChange: (grouping: readonly string[]) => void;

    readonly onSort: (propertyName: string) => void;

    readonly sorting: readonly DataGridSort[];
}
