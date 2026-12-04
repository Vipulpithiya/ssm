import type { Row } from "@tanstack/react-table";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";

/** Configures the compact record details popup. */
export interface DataGridMobileDetailsProps<TRow extends DataGridRow>
{
    /** Supplies the selected row while it remains in the current dataset. */
    readonly row: Row<DataGridFeatures<TRow>, TRow> | undefined;

    /** Controls whether the current details remain visible. */
    readonly open: boolean;

    /** Dismisses the selected record. */
    readonly onClose: () => void;
}
