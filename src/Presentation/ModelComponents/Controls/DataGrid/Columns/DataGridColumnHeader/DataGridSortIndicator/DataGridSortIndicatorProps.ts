import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridColumnHeaderProps } from "#platform/controls/DataGrid/Columns/DataGridColumnHeader/DataGridColumnHeaderProps.ts";

/** Contains only the column sort presentation state. */
export type DataGridSortIndicatorProps<TRow extends DataGridRow = DataGridRow> = Pick<DataGridColumnHeaderProps<TRow>, "column" | "sortDirection" | "sortCount" | "sortIndex">;
