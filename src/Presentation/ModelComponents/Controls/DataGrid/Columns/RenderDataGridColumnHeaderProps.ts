import type { HeaderContext } from "@tanstack/react-table";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";

/** Supplies the current TanStack header and its grid-owned render metadata. */
export type RenderDataGridColumnHeaderProps<TRow extends DataGridRow = DataGridRow> = HeaderContext<DataGridFeatures<TRow>, TRow>;
