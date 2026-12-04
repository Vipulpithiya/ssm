import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { RefObject } from "react";
import type { DataGridCopyOptions } from "#platform/controls/DataGrid/Copy/CreateDataGridCopyActions.ts";

/** Mounts one copy menu on an existing grid root without adding a layout wrapper. */
export interface DataGridContextMenuProps<TRow extends DataGridRow = DataGridRow> extends DataGridCopyOptions<TRow>
{
    /** Limits delegated pointer and keyboard handling to this grid instance. */
    readonly containerRef: RefObject<HTMLDivElement | null>;
}
