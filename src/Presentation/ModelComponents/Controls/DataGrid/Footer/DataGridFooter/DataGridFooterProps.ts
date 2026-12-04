import type { Table } from "@tanstack/react-table";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridLabels } from "#platform/controls/DataGrid/Contracts/DataGridLabels.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridQuery } from "#platform/controls/DataGrid/Contracts/DataGridQuery.ts";

/** Describes record counts, selection and paging beneath one grid viewport. */
export interface DataGridFooterProps<TRow extends DataGridRow = DataGridRow>
{
    readonly labels: DataGridLabels<TRow>;

    readonly onPageChange: (pageNumber: number, pageSize: number) => void;

    readonly pageSizeOptions: readonly number[];

    readonly query: DataGridQuery;

    readonly selectedRowCount: number;

    readonly sourceRowCount: number;

    readonly table: Table<DataGridFeatures<TRow>, TRow>;

    readonly totalRowCount: number;

    readonly visibleRowCount: number;
}
