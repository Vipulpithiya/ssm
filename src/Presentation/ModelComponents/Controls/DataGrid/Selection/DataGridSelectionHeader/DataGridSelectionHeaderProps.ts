import type { Table } from "@tanstack/react-table";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";

/** Configures current-page select-all behavior. */
export interface DataGridSelectionHeaderProps<TRow extends DataGridRow = DataGridRow>
{
    readonly label: string;

    readonly table: Table<DataGridFeatures<TRow>, TRow>;

    readonly touchTarget?: boolean;
}
