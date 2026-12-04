import type { Row } from "@tanstack/react-table";
import type { VirtualItem } from "@tanstack/react-virtual";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";

/** Supplies existing virtual-row geometry and labels to a full-width group band. */
export interface VirtualGridGroupRowProps<TRow extends DataGridRow = DataGridRow>
{
    readonly collapseLabel: (row: TRow) => string;

    readonly expandLabel: (row: TRow) => string;

    readonly headerHeight: number;

    readonly pinnedBackgroundColor: string;

    readonly row: Row<DataGridFeatures<TRow>, TRow>;

    /** Identifies an interior row boundary in the complete current-page order. */
    readonly nextRow?: Row<DataGridFeatures<TRow>, TRow> | undefined;

    readonly rowHeight: number;

    readonly rowIndexOffset: number;

    /** Uses table width only while no horizontal viewport measurement is available. */
    readonly viewportWidth?: number | undefined;

    readonly virtualRow: VirtualItem;
}
