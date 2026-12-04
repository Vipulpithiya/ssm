import type { Row } from "@tanstack/react-table";
import type { DataGridLabels } from "#platform/controls/DataGrid/Contracts/DataGridLabels.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";

/** Configures one compact record with its existing actions and selection. */
export interface DataGridMobileRowProps<TRow extends DataGridRow>
{
    /** Supplies the current table row. */
    readonly row: Row<DataGridFeatures<TRow>, TRow>;

    /** Supplies accessible action labels. */
    readonly labels: Required<DataGridLabels<TRow>>;

    /** Opens the complete record details. */
    readonly onDetails: (rowId: string) => void;
}
