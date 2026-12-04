import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridViewportProps } from "#platform/controls/DataGrid/DataGridViewport/DataGridViewportProps.ts";

/** Supplies only viewport feedback and its header offset. */
export interface DataGridStatusOverlayProps<TRow extends DataGridRow = DataGridRow> extends Pick<DataGridViewportProps<TRow>, "loading" | "loadingDescription" | "emptyDescription" | "errorTitle" | "errorActions" | "errorDescription">
{
    readonly footerHeight?: number;

    readonly headerHeight: number;
}
