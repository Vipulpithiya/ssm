import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { CompiledDataGridColumn } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { DataGridSearchMode } from "#platform/controls/DataGrid/Contracts/DataGridConfiguration.ts";
import type { DataGridLabels } from "#platform/controls/DataGrid/Contracts/DataGridLabels.ts";
import type { SortDirection } from "@tanstack/react-table";
import type { MouseEventHandler, TouchEventHandler } from "react";

/** Configures one compiled grid header and optional column search. */
export interface DataGridColumnHeaderProps<TRow extends DataGridRow = DataGridRow>
{
    readonly column: CompiledDataGridColumn;

    readonly grouped: boolean;

    readonly groupLabel: string;

    readonly labels?: Partial<DataGridLabels<TRow>>;

    readonly onAutoFit: (font?: string) => void;

    readonly onGroup: () => void;

    readonly onPin?: (position: false | "start" | "end") => void;

    readonly onResizeBy: (delta: number) => void;

    readonly onResizeMouseDown: MouseEventHandler<HTMLElement>;

    readonly onResizeTouchStart: TouchEventHandler<HTMLElement>;

    readonly onSearch: (propertyName: string, query: string) => void;

    readonly onSearchChange: (propertyName: string, query: string) => void;

    readonly onSort: (additive: boolean) => void;

    readonly onSortDirection?: (direction: false | SortDirection) => void;

    readonly pinned?: false | "start" | "end";

    readonly query: string;

    readonly resizeLabel: string;

    readonly searchDelayMilliseconds: number;

    readonly searchLabel: string;

    readonly searchMode: DataGridSearchMode;

    readonly sortCount?: number;

    readonly sortDirection: false | SortDirection;

    readonly sortIndex: number;

    readonly sortLabel: string;
}
