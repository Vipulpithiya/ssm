import type { Table } from "@tanstack/react-table";
import { DataGridCellKinds, type CompiledDataGridColumn, type DataGridFormatOptions } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { createDataGridPreferences, type DataGridConfiguration, type DataGridPreferences } from "#platform/controls/DataGrid/Contracts/DataGridConfiguration.ts";
import { measureDataGridColumnWidth, type MeasureDataGridColumnWidthOptions } from "./MeasureDataGridColumnWidth.ts";
import { normalizeDataGridColumns } from "./NormalizeDataGridColumns.ts";

const MaximumAutoFitColumnWidth = 400;

/** Supplies original column metadata and full loaded rows for a reset's final sizing pass. */
export interface DataGridResetAutoFitOptions<TRow extends DataGridRow = DataGridRow>
{
    readonly columns: readonly CompiledDataGridColumn[];

    readonly measurement?: MeasureDataGridColumnWidthOptions;

    readonly rows: readonly TRow[];
}

/** Shares the active font, bounded sample and formatter options between manual and reset fitting. */
export function createDataGridAutoFitOptions(font: string, sampleSize?: number, formatOptions?: DataGridFormatOptions): MeasureDataGridColumnWidthOptions
{
    return { font, ...(sampleSize === undefined ? {} : { sampleSize }), ...(formatOptions === undefined ? {} : { formatOptions }) };
}

function isDataColumn(column: CompiledDataGridColumn): boolean
{
    return !column.hidden && column.kind !== DataGridCellKinds.Action && column.kind !== DataGridCellKinds.Selection;
}

function measureAutoFitWidth(column: CompiledDataGridColumn, rows: readonly DataGridRow[], options?: MeasureDataGridColumnWidthOptions): number
{
    return Math.min(MaximumAutoFitColumnWidth, measureDataGridColumnWidth(column, rows, options));
}

/** Fits the restored default layout without reading stale table visibility or filtered rows. */
export function createAutoFitResetPreferences<TRow extends DataGridRow = DataGridRow>(configuration: DataGridConfiguration, options: DataGridResetAutoFitOptions<TRow>): DataGridPreferences
{
    const columns = normalizeDataGridColumns(options.columns);
    const columnSizes: Record<string, number> = {};
    for (const column of columns)
    {
        if (isDataColumn(column))
        {
            columnSizes[column.propertyName] = measureAutoFitWidth(column, options.rows, options.measurement);
        }
    }

    return { ...createDataGridPreferences(configuration), columnOrder: columns.map((column) => column.propertyName), columnSizes };
}

/** Fits visible data columns in one state update using the bounded text sampler. */
export function autoFitDataGridColumns<TRow extends DataGridRow = DataGridRow>(columns: readonly CompiledDataGridColumn[], rows: readonly TRow[], table: Table<DataGridFeatures<TRow>, TRow>, options: MeasureDataGridColumnWidthOptions): void
{
    const compiled = new Map(columns.map((column) => [ column.propertyName, column ]));
    const sizes: Record<string, number> = {};
    for (const column of table.getVisibleLeafColumns())
    {
        const metadata = compiled.get(column.id);
        if (metadata !== undefined && isDataColumn(metadata))
        {
            sizes[column.id] = measureAutoFitWidth(metadata, rows, options);
        }
    }
    table.setColumnSizing((current) => ({ ...current, ...sizes }));
}
