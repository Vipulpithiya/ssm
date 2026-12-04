import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridViewProps } from "#platform/controls/DataGrid/DataGridViewProps.ts";

/** Reuses the shared grid state in its compact list presentation. */
export type DataGridMobileListProps<TRow extends DataGridRow> = DataGridViewProps<TRow>;
