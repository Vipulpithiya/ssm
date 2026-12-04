import type { CellContext } from "@tanstack/react-table";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";

/** Supplies the current TanStack cell and its grid-owned render metadata. */
export type RenderDataGridCellProps<TRow extends DataGridRow = DataGridRow> = CellContext<DataGridFeatures<TRow>, TRow> &
{
    /** Allows complete values to wrap outside the table viewport. */
    readonly wrap?: boolean;
};
