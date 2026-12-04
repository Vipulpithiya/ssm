import type { CompiledDataGridColumn, DataGridFormatOptions } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import { formatDataGridValue } from "#platform/controls/DataGrid/Formatting/DataGridValueFormatter.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";

const MinimumColumnWidth = 80;
const DefaultSampleSize = 100;
const HeaderAllowance = 104;
const CellAllowance = 40;
let measurementContext: CanvasRenderingContext2D | null | undefined;

function canvasContext(): CanvasRenderingContext2D | null
{
    if (measurementContext !== undefined)
    {
        return measurementContext;
    }
    if (typeof document === "undefined")
    {
        measurementContext = null;

        return measurementContext;
    }
    measurementContext = document.createElement("canvas").getContext("2d");

    if (measurementContext !== null)
    {
        measurementContext.font = "14px sans-serif";
    }

    return measurementContext;
}

function defaultMeasureText(text: string): number
{
    return canvasContext()?.measureText(text).width ?? Array.from(text).length * 8;
}

/** Measures text with the current browser canvas and deterministic server fallback. */
export function measureDataGridTextWidth(text: string, font?: string): number
{
    const context = canvasContext();
    if (context !== null)
    {
        context.font = font ?? "14px sans-serif";
    }

    return context?.measureText(text).width ?? Array.from(text).length * 8;
}

/** Configures bounded column auto-fit measurement. */
export interface MeasureDataGridColumnWidthOptions
{
    /** Font resolved from the current theme for consistent header and cell measurement. */
    readonly font?: string;

    /** Optional application-owned value formatting. */
    readonly formatOptions?: DataGridFormatOptions;

    /** Optional deterministic text measurer used by tests or custom renderers. */
    readonly measureText?: (text: string) => number;

    /** Maximum evenly distributed rows inspected. */
    readonly sampleSize?: number;

    /** Measures every supplied page row instead of sampling the source dataset. */
    readonly entirePage?: boolean;
}

/** Measures one column using its header and a bounded, evenly distributed row sample. */
export function measureDataGridColumnWidth(column: CompiledDataGridColumn, rows: readonly DataGridRow[], options: MeasureDataGridColumnWidthOptions = {}): number
{
    if (column.kind === "selection" || column.kind === "action")
    {
        return column.kind === "selection" ? 44 : 48;
    }
    const context = options.measureText === undefined ? canvasContext() : null;
    if (context !== null)
    {
        context.font = options.font ?? "14px sans-serif";
    }
    const measureText = options.measureText ?? defaultMeasureText;
    const sampleSize = options.entirePage === true ? Math.max(1, rows.length) : Math.max(1, Math.min(500, Math.trunc(options.sampleSize ?? DefaultSampleSize)));
    let measuredWidth = measureText(column.displayName) + HeaderAllowance;
    const stride = Math.max(1, Math.ceil(rows.length / sampleSize));
    let samples = 0;
    for (let rowIndex = 0; rowIndex < rows.length && samples < sampleSize; rowIndex += stride)
    {
        const row = rows[rowIndex];
        if (row !== undefined)
        {
            measuredWidth = Math.max(measuredWidth, measureText(formatDataGridValue(column, row[column.propertyName], options.formatOptions)) + CellAllowance);

            samples += 1;
        }
    }

    return Math.max(MinimumColumnWidth, Math.ceil(measuredWidth));
}
