import type { Row } from "@tanstack/react-table";
import type { VirtualItem } from "@tanstack/react-virtual";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";

/** Configures one fixed-height virtual row. */
export interface VirtualGridRowProps<TRow extends DataGridRow = DataGridRow>
{
    readonly collapseLabel: (row: TRow) => string;

    readonly expandLabel: (row: TRow) => string;

    /** Removes the sticky-header scroll margin from body-relative positioning. */
    readonly headerHeight: number;

    readonly pinnedBackgroundColor: string;

    readonly row: Row<DataGridFeatures<TRow>, TRow>;

    /** Includes unmounted neighbors in the current sorted and filtered row order. */
    readonly previousRow?: Row<DataGridFeatures<TRow>, TRow> | undefined;

    readonly nextRow?: Row<DataGridFeatures<TRow>, TRow> | undefined;

    readonly rowHeight: number;

    /** Includes header and preceding-page rows in the accessible row position. */
    readonly rowIndexOffset: number;

    readonly selectedBackgroundColor: string;

    readonly stripedBackgroundColor?: string | undefined;

    /** Keeps synthetic group bands inside the measured horizontal viewport. */
    readonly viewportWidth?: number | undefined;

    readonly virtualRow: VirtualItem;
}
