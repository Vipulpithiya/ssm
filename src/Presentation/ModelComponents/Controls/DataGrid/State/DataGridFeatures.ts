import { cellSelectionFeature, columnGroupingFeature, columnOrderingFeature, columnPinningFeature, columnResizingFeature, columnSizingFeature, columnVisibilityFeature, createExpandedRowModel, createGroupedRowModel, createPaginatedRowModel, createSortedRowModel, metaHelper, rowAggregationFeature, rowExpandingFeature, rowPaginationFeature, rowSortingFeature, rowSelectionFeature, tableFeatures, type Row, type Table } from "@tanstack/react-table";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridColumnMeta } from "#platform/controls/DataGrid/Columns/DataGridColumnMeta.ts";
import { createDataGridPageRowModel } from "./DataGridPageRowModel.ts";

const SharedFeatures = tableFeatures({
    cellSelectionFeature,
    columnSizingFeature,
    columnResizingFeature,
    columnOrderingFeature,
    columnVisibilityFeature,
    columnPinningFeature,
    rowAggregationFeature,
    columnGroupingFeature,
    groupedRowModel: createGroupedRowModel(),
    rowExpandingFeature,
    expandedRowModel: createExpandedRowModel(),
    rowSelectionFeature,
    rowSortingFeature,
    sortedRowModel: createSortedRowModel(),
    rowPaginationFeature,
    paginatedRowModel: createPaginatedRowModel(),
});

/** Private links to dataset semantics, independent of presentation row bindings. */
export interface DataGridTableMeta<TRow extends DataGridRow>
{
    readonly pageRows?: readonly Row<DataGridFeatures<TRow>, TRow>[];

    readonly groupRows?: readonly Row<DataGridFeatures<TRow>, TRow>[];

    readonly dataset?: Table<DataGridFeatures<TRow>, TRow>;
}

/** Exact feature set, retaining the consumer's row type in column metadata. */
export type DataGridFeatures<TRow extends DataGridRow = DataGridRow> = typeof SharedFeatures & { readonly columnMeta: DataGridColumnMeta<TRow>; readonly tableMeta: DataGridTableMeta<TRow> };

/** Creates typed metadata without rebuilding the shared row-processing engines. */
export function createDataGridFeatures<TRow extends DataGridRow = DataGridRow>(pageOnly = false): DataGridFeatures<TRow>
{
    return tableFeatures({ ...SharedFeatures, ...(pageOnly ? { coreRowModel: createDataGridPageRowModel<TRow>() } : {}), columnMeta: metaHelper<DataGridColumnMeta<TRow>>(), tableMeta: metaHelper<DataGridTableMeta<TRow>>() });
}

/** Default feature set for dynamic consumers. */
export const DataGridFeatures = createDataGridFeatures();
