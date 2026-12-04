import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridViewProps } from "#platform/controls/DataGrid/DataGridViewProps.ts";

/** Reuses the shared grid state in its compact totals presentation. */
export type DataGridMobileTotalsProps<TRow extends DataGridRow> = DataGridViewProps<TRow>;
