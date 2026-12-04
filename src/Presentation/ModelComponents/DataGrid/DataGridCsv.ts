import type { DataGridColumn, DataGridRow } from "@/Domain/DataGrid/DataGridModel";
import { formatMasterCalendar } from "#platform/controls/DataGrid/Formatting/DataGridValueFormatter.ts";

export function displayValue(value: unknown, column: DataGridColumn): string
{
    if (value === null || value === undefined || value === "") return "—";
    if (column.kind === "boolean")
    {
        if (typeof value === "boolean" || value === 0 || value === 1) return value ? "Yes" : "No";
    }
    if (column.kind === "number" && (typeof value === "number" || typeof value === "string" && value.trim() && Number.isFinite(Number(value))))
    {
        return Number(value).toLocaleString(undefined, { minimumFractionDigits: column.decimals ?? 0, maximumFractionDigits: column.decimals ?? 0 });
    }
    if (column.kind === "date")
    {
        if (column.prefix !== "DM") return formatMasterCalendar(value, "DATETIME", { fallback: String(value) });
        const date = new Date(String(value));
        if (!Number.isNaN(date.getTime()))
        {
            return date.toLocaleDateString(undefined, { month: "short", year: "numeric" });
        }
    }
    return String(value);
}

function csvCell(value: unknown): string
{
    const raw = String(value ?? "");
    // Prevent spreadsheet formula execution when downloading untrusted DB values.
    const safe = /^[=+@\-\t\r]/u.test(raw) ? "'" + raw : raw;
    return '"' + safe.replaceAll('"', '""') + '"';
}

export function downloadDataGridCsv(rows: readonly DataGridRow[], columns: readonly DataGridColumn[]): void
{
    const visible = columns.filter((column) => column.kind !== "action");
    const content = [ visible.map((column) => csvCell(column.heading)).join(","), ...rows.map((row) =>
        visible.map((column) => csvCell(displayValue(row[column.field], column))).join(",")) ].join("\r\n");
    const url = URL.createObjectURL(new Blob([ "\uFEFF", content ], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "DataGrid.csv";
    anchor.click();
    URL.revokeObjectURL(url);
}
