import type { RefObject } from "react";
import type { Column, Row } from "@tanstack/react-table";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridCellFocusHandler } from "#platform/controls/DataGrid/Accessibility/DataGridKeyboard.ts";

/** Configures the fixed-height virtual table body. */
export interface VirtualGridBodyProps<TRow extends DataGridRow = DataGridRow>
{
    /** Keeps the current native column owner available when presentation metadata changes. */
    readonly columns?: readonly Column<DataGridFeatures<TRow>, TRow>[] | undefined;

    readonly collapseLabel: (row: TRow) => string;

    readonly expandLabel: (row: TRow) => string;

    /** Registers the offscreen-cell focus bridge for the viewport key handler. */
    readonly focusCellRef: RefObject<DataGridCellFocusHandler | null>;

    /** Accounts for sticky header height in virtual offsets and keyboard scrolling. */
    readonly headerHeight: number;

    readonly overscan: number;

    readonly pinnedBackgroundColor: string;

    /** Prevents gestures from using a retained page before its replacement commits. */
    readonly preparing?: boolean | undefined;

    readonly rowHeight: number;

    /** Adds header and previous-page rows to the accessible row index. */
    readonly rowIndexOffset: number;

    readonly rows: readonly Row<DataGridFeatures<TRow>, TRow>[];

    readonly scrollElementRef: RefObject<HTMLDivElement | null>;

    readonly selectedBackgroundColor: string;

    readonly stripedBackgroundColor?: string | undefined;

    readonly viewportHeight: number;
}
