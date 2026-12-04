import type { KeyboardEvent, ReactNode } from "react";
import type { HeaderGroup, Row } from "@tanstack/react-table";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridCellFocusHandler } from "#platform/controls/DataGrid/Accessibility/DataGridKeyboard.ts";

/** Configures the virtualized table viewport. */
export interface DataGridViewportProps<TRow extends DataGridRow = DataGridRow>
{
    readonly collapseLabel: (row: TRow) => string;

    readonly emptyDescription: ReactNode;

    readonly errorActions?: ReactNode | undefined;

    readonly errorDescription?: ReactNode | undefined;

    readonly errorTitle?: ReactNode | undefined;

    readonly expandLabel: (row: TRow) => string;

    readonly footer?: ReactNode | undefined;

    /** Includes a rendered aggregate footer in the total accessible row count. */
    readonly footerRowCount?: number | undefined;

    readonly gridLabel: string;

    readonly headerGroups: readonly HeaderGroup<DataGridFeatures<TRow>, TRow>[];

    readonly loading: boolean;

    readonly loadingDescription?: ReactNode | undefined;

    /** Handles a key with a bridge that can mount and focus an offscreen cell. */
    readonly onKeyDown: (event: KeyboardEvent<HTMLElement>, focusCell: DataGridCellFocusHandler) => void;

    readonly overscan: number;

    readonly partialDataDescription?: ReactNode | undefined;

    /** Blocks row actions and selection while a matching dataset is being prepared. */
    readonly preparing?: boolean;

    readonly pinnedBackgroundColor: string;

    readonly rowHeight: number;

    /** Adds the preceding ungrouped page rows to accessible row positions. */
    readonly rowIndexOffset?: number | undefined;

    readonly rows: readonly Row<DataGridFeatures<TRow>, TRow>[];

    readonly selectedBackgroundColor: string;

    readonly stripedBackgroundColor?: string | undefined;

    /** Gets the complete logical data-row count when known; headers are added internally. */
    readonly totalRowCount?: number | undefined;

    readonly totalWidth: number;

    /** Overrides remaining-viewport sizing; omitted values adapt to layout and window changes. */
    readonly viewportHeight?: number | undefined;
}
