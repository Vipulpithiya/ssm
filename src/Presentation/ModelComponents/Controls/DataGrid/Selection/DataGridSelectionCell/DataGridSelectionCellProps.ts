import type { Row } from "@tanstack/react-table";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";

/** Configures one stable-ID row-selection checkbox. */
export interface DataGridSelectionCellProps<TRow extends DataGridRow = DataGridRow>
{
    readonly label: string;

    readonly row: Row<DataGridFeatures<TRow>, TRow>;

    readonly touchTarget?: boolean;
}
