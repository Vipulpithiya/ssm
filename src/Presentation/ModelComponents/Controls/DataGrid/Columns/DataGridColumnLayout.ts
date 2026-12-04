import type { Column } from "@tanstack/react-table";
import type { CSSProperties } from "react";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { DataGridCellKinds } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";

/** Creates consistent width and logical sticky offsets for a visible column. */
export function createDataGridColumnStyle<TRow extends DataGridRow = DataGridRow>(column: Column<DataGridFeatures<TRow>, TRow>, pinnedBackgroundColor: string, header: boolean): CSSProperties
{
    const pinned = column.getIsPinned();
    const index = column.columnDef.meta?.layoutIndex;
    const size = index === undefined ? column.getSize() : `var(--grid-c${index}-width, ${column.getSize()}px)`;

    return {
        backgroundColor: header || pinned !== false ? pinnedBackgroundColor : undefined,
        alignItems: "center",
        justifyContent: header || column.columnDef.meta?.column.kind === DataGridCellKinds.Selection ? "center" : undefined,
        boxSizing: "border-box",
        display: "flex",
        flex: `0 0 ${typeof size === "number" ? `${size}px` : size}`,
        insetInlineEnd: pinned === "end" ? index === undefined ? column.getAfter("end") : `var(--grid-c${index}-end, ${column.getAfter("end")}px)` : undefined,
        insetInlineStart: pinned === "start" ? index === undefined ? column.getStart("start") : `var(--grid-c${index}-start, ${column.getStart("start")}px)` : undefined,
        position: pinned === false ? "relative" : "sticky",
        minWidth: 0,
        width: size,
        zIndex: header ? (pinned === false ? 3 : 4) : (pinned === false ? 0 : 2),
    };
}
