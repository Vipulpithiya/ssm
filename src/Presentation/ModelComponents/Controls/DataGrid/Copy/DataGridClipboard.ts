import { isRecord } from "#platform/shared/Runtime/IsRecord.ts";
import { DataGridCellKinds, type CompiledDataGridColumn, type DataGridFormatOptions } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import { formatDataGridValue } from "#platform/controls/DataGrid/Formatting/DataGridValueFormatter.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";

interface ClipboardWriter
{
    writeText(text: string): Promise<void>;
}

function isClipboardWriter(value: unknown): value is ClipboardWriter
{
    return isRecord(value) && typeof value["writeText"] === "function";
}

function tsvField(value: string): string
{
    const safeValue = /^[=+\-@\t\r\n]/u.test(value) ? `'${value}` : value;

    return /[\t\r\n"]/u.test(safeValue) ? `"${safeValue.replaceAll("\"", "\"\"")}"` : safeValue;
}

function copyableColumns(columns: readonly CompiledDataGridColumn[]): readonly CompiledDataGridColumn[]
{
    const result: CompiledDataGridColumn[] = [];
    for (const column of columns)
    {
        if (!column.hidden && column.kind !== DataGridCellKinds.Action && column.kind !== DataGridCellKinds.Selection)
        {
            result.push(column);
        }
    }

    return result;
}

function clipboardValue(value: unknown): string
{
    if (value === null || value === undefined)
    {
        return "";
    }
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean" || typeof value === "bigint")
    {
        return String(value);
    }
    try
    {
        const serialized: unknown = JSON.stringify(value);

        return typeof serialized === "string" ? serialized : "";
    }
    catch
    {
        return "";
    }
}

/** Serializes formatted rows as formula-safe TSV; existing callers include headers by default. */
export function serializeDataGridRowsToTsv(rows: readonly DataGridRow[], columns: readonly CompiledDataGridColumn[], formatOptions?: DataGridFormatOptions, includeHeaders = true): string
{
    const copiedColumns = copyableColumns(columns);
    const lines: string[] = includeHeaders ? [ copiedColumns.map((column) => tsvField(column.displayName)).join("\t") ] : [];
    for (const row of rows)
    {
        const fields: string[] = [];
        for (const column of copiedColumns)
        {
            fields.push(tsvField(formatDataGridValue(column, row[column.propertyName], formatOptions)));
        }
        lines.push(fields.join("\t"));
    }

    return lines.join("\r\n");
}

/** Serializes one or more selected cell rectangles as spreadsheet-safe TSV blocks. */
export function serializeDataGridCellRangesToTsv(ranges: readonly (readonly (readonly unknown[])[])[]): string
{
    const blocks: string[] = [];
    for (const range of ranges)
    {
        const lines: string[] = [];
        for (const row of range)
        {
            lines.push(row.map((value) => tsvField(clipboardValue(value))).join("\t"));
        }
        blocks.push(lines.join("\r\n"));
    }

    return blocks.join("\r\n\r\n");
}

/** Serializes one formatted column, retaining its display header unless explicitly omitted. */
export function serializeDataGridColumnToTsv(rows: readonly DataGridRow[], column: CompiledDataGridColumn, formatOptions?: DataGridFormatOptions, includeHeaders = true): string
{
    const lines = includeHeaders ? [ tsvField(column.displayName) ] : [];
    for (const row of rows)
    {
        lines.push(tsvField(formatDataGridValue(column, row[column.propertyName], formatOptions)));
    }

    return lines.join("\r\n");
}

/** Serializes selected rows to guarded JSON using copyable formatted fields only. */
export function serializeDataGridRowsToJson(rows: readonly DataGridRow[], columns: readonly CompiledDataGridColumn[], formatOptions?: DataGridFormatOptions): string
{
    const copiedColumns = copyableColumns(columns);
    const records: Array<Record<string, string>> = [];
    for (const row of rows)
    {
        const record = Object.fromEntries(copiedColumns.map((column): readonly [ string, string ] => [ column.propertyName, formatDataGridValue(column, row[column.propertyName], formatOptions) ]));
        records.push(record);
    }

    return JSON.stringify(records, null, 2);
}

/** Writes clipboard text through an injected writer or the native Clipboard API. */
export async function writeDataGridClipboard(text: string, writer?: (value: string) => Promise<void>): Promise<void>
{
    if (writer !== undefined)
    {
        await writer(text);

        return;
    }
    const clipboard: unknown = typeof navigator === "undefined" ? undefined : navigator.clipboard;
    if (!isClipboardWriter(clipboard))
    {
        throw new Error("Clipboard access is unavailable.");
    }
    await clipboard.writeText(text);
}
