import type { Cell } from "@tanstack/react-table";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";

/** Configures grouped, aggregate, placeholder and expandable cell rendering. */
export interface DataGridRenderedCellProps<TRow extends DataGridRow = DataGridRow>
{
    readonly cell: Cell<DataGridFeatures<TRow>, TRow>;

    readonly collapseLabel: string;

    readonly expandLabel: string;

    readonly showExpandControl: boolean;
}
