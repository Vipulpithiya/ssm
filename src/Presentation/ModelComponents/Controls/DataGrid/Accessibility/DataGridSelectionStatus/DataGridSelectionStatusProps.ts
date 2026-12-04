import type { ReactNode } from "react";
import type { Table } from "@tanstack/react-table";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";

/** Configures live row and cell selection announcements. */
export interface DataGridSelectionStatusProps<TRow extends DataGridRow = DataGridRow>
{
    readonly cellLabel: (count: number) => ReactNode;

    readonly rowLabel: (count: number) => ReactNode;

    readonly selectedRowCount: number;

    readonly table: Table<DataGridFeatures<TRow>, TRow>;
}
