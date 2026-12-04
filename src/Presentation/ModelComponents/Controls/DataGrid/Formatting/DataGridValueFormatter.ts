import type { MasterFormat } from "#platform/shared/Data/MasterData.ts";
import type { CompiledDataGridColumn, DataGridFormatOptions } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import { masterCalendarValue, masterComparable, masterTimeValue } from "./DataGridDefinitionValues.ts";

const NumberFormats = new Map<string, Intl.NumberFormat>();
const Months = [ "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec" ];

/** Formats finite numbers with bounded cached native locale formatters. */
function formatMasterNumber(value: number, precision: number, options: DataGridFormatOptions, grouping = true): string
{
    if (options.numberFormatter !== undefined)
    {
        return options.numberFormatter(value, precision, grouping);
    }
    const key = `${options.locale ?? "default"}:${precision.toString()}:${String(grouping)}`;
    let formatter = NumberFormats.get(key);
    if (formatter === undefined)
    {
        formatter = new Intl.NumberFormat(options.locale, { minimumFractionDigits: precision, maximumFractionDigits: precision, useGrouping: grouping });
        if (NumberFormats.size >= 64)
        {
            NumberFormats.clear();
        }
        NumberFormats.set(key, formatter);
    }

    return formatter.format(value);
}

function formatDuration(value: number): string
{
    const whole = Math.trunc(Math.abs(value));
    const hours = Math.floor(whole / 3600).toString().padStart(2, "0");
    const minutes = Math.floor(whole % 3600 / 60).toString().padStart(2, "0");
    const seconds = (whole % 60).toString().padStart(2, "0");

    return `${value < 0 ? "-" : ""}${hours}:${minutes}:${seconds}`;
}

/** Formats calendar values without converting the server presentation timezone. */
export function formatMasterCalendar(value: unknown, format: Extract<MasterFormat, "DATE" | "DATETIME" | "DATETIME_TZ" | "MONTH">, options: DataGridFormatOptions = {}): string
{
    const timestamp = masterCalendarValue(value, format);
    if (timestamp === undefined || typeof value !== "string")
    {
        return options.fallback ?? "";
    }
    const date = new Date(Math.floor(timestamp));
    if (options.dateFormatter !== undefined)
    {
        return options.dateFormatter(date, format === "DATE" ? "date" : format === "MONTH" ? "month" : "dateTime");
    }
    const month = Months[date.getUTCMonth()] ?? "";
    const year = date.getUTCFullYear().toString().padStart(4, "0");
    if (format === "MONTH")
    {
        return `${month}-${year}`;
    }
    const day = date.getUTCDate().toString().padStart(2, "0");
    const text = `${day}-${month}-${year}`;

    return format === "DATE" ? text : `${text} ${value.slice(11, 19) || "00:00:00"}`;
}

function formatYear(value: unknown, fallback: string): string
{
    const year = masterComparable(value, "YEAR");

    return typeof year === "number" ? year.toString().padStart(4, "0") : fallback;
}

function formatNumeric(column: CompiledDataGridColumn, value: unknown, options: DataGridFormatOptions): string
{
    if (typeof value !== "number" || !Number.isFinite(value))
    {
        return options.fallback ?? "";
    }

    return column.kind === "duration" ? formatDuration(value) : formatMasterNumber(value, column.decimalPlaces ?? 0, options);
}

function formatPrimitive(value: unknown, fallback: string): string
{
    return typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? String(value) : fallback;
}

function formatBoolean(value: unknown, fallback: string): string
{
    return typeof value === "boolean" ? value ? "Yes" : "No" : fallback;
}

function formatTime(value: unknown, fallback: string): string
{
    return masterTimeValue(value) === undefined || typeof value !== "string" ? fallback : value;
}

function formatDefinedValue(column: CompiledDataGridColumn, value: unknown, options: DataGridFormatOptions): string
{
    const fallback = options.fallback ?? "";
    const format = column.definition?.Format_Key;
    switch (format)
    {
        case "NUMBER":
        case "DURATION": return formatNumeric(column, value, options);
        case "BOOLEAN": return formatBoolean(value, fallback);
        case "TIME": return formatTime(value, fallback);
        case "YEAR": return formatYear(value, fallback);
        case "DATE":
        case "DATETIME":
        case "DATETIME_TZ":
        case "MONTH": return formatMasterCalendar(value, format, options);
        case "TEXT":
        case "BADGE":
        case "LINK":
        case "IMAGE":
        case "FILE":
        case undefined: return formatPrimitive(value, fallback);
        default: return fallback;
    }
}

/** Formats definition-based cells without shifting server calendar values. */
export function formatDataGridValue(column: CompiledDataGridColumn, value: unknown, options: DataGridFormatOptions = {}): string
{
    const style = column.valueStyles?.find((rule) => rule.matches(value))?.style;
    if (style?.Display_Text !== undefined)
    {
        return style.Display_Text;
    }

    return value === null || value === undefined ? options.fallback ?? "" : formatDefinedValue(column, value, options);
}

/** Formats totals without applying source-row rules to aggregate values. */
export function formatDataGridAggregate(column: CompiledDataGridColumn, value: unknown, options: DataGridFormatOptions = {}): string
{
    if (column.definition?.Aggregate === "COUNT")
    {
        return typeof value === "number" ? formatMasterNumber(value, 0, options) : options.fallback ?? "";
    }

    return formatDataGridValue({ ...column, valueStyles: [] }, value, options);
}
