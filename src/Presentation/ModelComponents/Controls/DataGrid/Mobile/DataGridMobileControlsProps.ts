import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridViewProps } from "#platform/controls/DataGrid/DataGridViewProps.ts";

/** Supplies the existing grid state to compact filter and sort controls. */
export type DataGridMobileControlsProps<TRow extends DataGridRow> = DataGridViewProps<TRow>;
