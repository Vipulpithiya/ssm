import type { ReactNode, RefObject } from "react";
import type { Table } from "@tanstack/react-table";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";

/** Defines the shared horizontal viewport and table for grid sections. */
export interface DataGridColumnWindowProps<TRow extends DataGridRow>
{
    /** Gets the grid sections that share the column window. */
    readonly children: ReactNode;

    /** Gets the measured horizontal scroll element. */
    readonly scrollElementRef: RefObject<HTMLDivElement | null>;

    /** Gets the current table, when row processing has completed. */
    readonly table: Table<DataGridFeatures<TRow>, TRow> | undefined;
}
