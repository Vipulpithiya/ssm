import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { RefObject } from "react";
import type { SortingState } from "@tanstack/react-table";
import type { DataGridViewportProps } from "#platform/controls/DataGrid/DataGridViewport/DataGridViewportProps.ts";

/** Shares the measured header element with the virtual viewport. */
export interface DataGridHeaderProps<TRow extends DataGridRow = DataGridRow> extends Pick<DataGridViewportProps<TRow>, "headerGroups" | "rowHeight" | "pinnedBackgroundColor">
{
    readonly headerRef: RefObject<HTMLTableSectionElement | null>;

    readonly sorting?: SortingState | undefined;
}
