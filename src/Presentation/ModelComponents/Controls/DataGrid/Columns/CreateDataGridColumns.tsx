import { aggregateMasterRows } from "#platform/controls/DataGrid/Grouping/AggregateMasterRows.ts";
import { masterComparable } from "#platform/controls/DataGrid/Formatting/DataGridDefinitionValues.ts";
import { aggregationFn_sum, createColumnHelper, sortFn_basic, sortFn_text, type ColumnDef, type SortFn } from "@tanstack/react-table";
import { resolveDataGridCellRenderer } from "#platform/controls/DataGrid/Contracts/DataGridCellRenderer.ts";
import { DataGridCellKinds, type CompiledDataGridColumn, type DataGridCellKind } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { CreateDataGridColumnsOptions } from "./CreateDataGridColumnsProps.ts";
import { renderDataGridColumnHeader } from "./RenderDataGridColumnHeader.tsx";
import { renderDataGridCell } from "./RenderDataGridCell.tsx";
import type { DataGridActionColumn } from "./DataGridActionColumn.ts";
import { getDataGridActionColumnWidth, normalizeDataGridColumns } from "./NormalizeDataGridColumns.ts";
import { measureDataGridColumnWidth } from "./MeasureDataGridColumnWidth.ts";
/** Shares column render metadata with the grid's typed feature definition. */
export type { DataGridColumnMeta } from "./DataGridColumnMeta.ts";

const DefaultColumnWidth = 160;
const NonSelectableCellKinds = new Set<DataGridCellKind>([
    DataGridCellKinds.Action,
    DataGridCellKinds.File,
    DataGridCellKinds.Image,
    DataGridCellKinds.Link,
    DataGridCellKinds.Selection,
]);

function resolveSortFunction<TRow extends DataGridRow = DataGridRow>(column: CompiledDataGridColumn): SortFn<DataGridFeatures<TRow>, TRow>
{
    if (column.definition !== undefined || column.kind === DataGridCellKinds.Number || column.kind === DataGridCellKinds.Year || column.kind === DataGridCellKinds.Date || column.kind === DataGridCellKinds.DateTime || column.kind === DataGridCellKinds.Month)
    {
        return sortFn_basic;
    }

    return sortFn_text;
}

function numericValue(value: unknown): number | undefined
{
    if (typeof value === "number")
    {
        return Number.isFinite(value) ? value : undefined;
    }
    if (typeof value !== "string" || value.trim().length === 0)
    {
        return undefined;
    }
    const number = Number(value.replaceAll(",", ""));

    return Number.isFinite(number) ? number : undefined;
}

function accessorValue(column: CompiledDataGridColumn, row: DataGridRow): unknown
{
    const value = row[column.definition?.Field_Name ?? column.propertyName];
    if (column.definition !== undefined)
    {
        return value ?? undefined;
    }
    if (column.kind === DataGridCellKinds.Number || column.kind === DataGridCellKinds.Year)
    {
        return numericValue(value);
    }
    if (column.kind === DataGridCellKinds.Date || column.kind === DataGridCellKinds.DateTime || column.kind === DataGridCellKinds.Month)
    {
        const timestamp = value instanceof Date ? value.getTime() : typeof value === "string" || typeof value === "number" ? new Date(value).getTime() : Number.NaN;

        return Number.isFinite(timestamp) ? timestamp : undefined;
    }

    return value ?? undefined;
}

function createProcessingColumn<TRow extends DataGridRow>(column: CompiledDataGridColumn): ColumnDef<DataGridFeatures<TRow>, TRow>
{
    const helper = createColumnHelper<DataGridFeatures<TRow>, TRow>();

    return helper.accessor((row): unknown => accessorValue(column, row), {
        aggregationFn: !column.aggregate ? [] : column.definition === undefined ? aggregationFn_sum : {
            aggregate: (context): unknown => aggregateMasterRows(column, (context.groupingRow?.getLeafRows() ?? context.rows).flatMap((row) => row.subRows.length === 0 ? [ row.original ] : [])),
        },
        enableGrouping: column.groupable,
        enableCellSelection: !NonSelectableCellKinds.has(column.kind),
        enableMultiSort: column.sortable,
        enableSorting: column.sortable,
        id: column.propertyName,
        sortDescFirst: false,
        sortFn: column.definition === undefined ? resolveSortFunction(column) : (left, right): number =>
        {
            const a = masterComparable(left.getValue<unknown>(column.propertyName), column.definition?.Format_Key);
            const b = masterComparable(right.getValue<unknown>(column.propertyName), column.definition?.Format_Key);
            if (a === null || a === undefined || b === null || b === undefined)
            {
                return a === b ? 0 : a === null || a === undefined ? 1 : -1;
            }

            return a === b ? 0 : a < b ? -1 : 1;
        },
        sortUndefined: "last",
    });
}

/** Builds data-processing definitions independently of presentation state and callbacks. */
export function createDataGridProcessingColumns<TRow extends DataGridRow>(columns: readonly CompiledDataGridColumn[]): readonly ColumnDef<DataGridFeatures<TRow>, TRow>[]
{
    return normalizeDataGridColumns(columns).map((column) => createProcessingColumn<TRow>(column));
}

/** Creates memoizable dynamic columns with platform cells, search and sorting. */
export function createDataGridColumns<TRow extends DataGridRow = DataGridRow>(options: CreateDataGridColumnsOptions<TRow>): readonly ColumnDef<DataGridFeatures<TRow>, TRow>[]
{
    const result: ColumnDef<DataGridFeatures<TRow>, TRow>[] = [];
    const actionColumns: DataGridActionColumn<TRow>[] = [];
    for (const column of options.columns)
    {
        if (!column.hidden && column.kind === DataGridCellKinds.Action)
        {
            const renderer = resolveDataGridCellRenderer(options.cellRenderers, column);
            actionColumns.push(renderer === undefined ? { column } : { column, renderer });
        }
    }
    for (const column of normalizeDataGridColumns(options.columns))
    {
        const renderer = resolveDataGridCellRenderer(options.cellRenderers, column);
        const mergedAction = column.kind === DataGridCellKinds.Action;
        const narrow = column.kind === DataGridCellKinds.Selection || column.kind === DataGridCellKinds.Action;
        const minimumWidth = column.kind === DataGridCellKinds.Action ? getDataGridActionColumnWidth(actionColumns.length, actionColumns, options.actionRegistry, options.font) : column.kind === DataGridCellKinds.Selection ? 44 : measureDataGridColumnWidth(column, [], options.font === undefined ? {} : { font: options.font });
        result.push({
            ...createProcessingColumn<TRow>(column),
            id: column.propertyName,
            aggregatedCell: renderDataGridCell,
            cell: renderDataGridCell,
            meta: { column, layoutIndex: result.length, minimumWidth, options, ...(mergedAction ? { actionColumns } : {}), ...(renderer === undefined ? {} : { renderer }) },
            enableHiding: true,
            enablePinning: true,
            enableResizing: !narrow,
            header: renderDataGridColumnHeader,
            maxSize: narrow ? minimumWidth : Number.POSITIVE_INFINITY,
            minSize: minimumWidth,
            size: narrow ? minimumWidth : Math.max(minimumWidth, DefaultColumnWidth),
        });
    }

    return result;
}
