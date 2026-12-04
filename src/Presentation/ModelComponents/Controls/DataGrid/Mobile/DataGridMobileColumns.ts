import type { CompiledDataGridColumn } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";

interface DataGridMobileColumns
{
    readonly heading: CompiledDataGridColumn | undefined;

    readonly summary: readonly CompiledDataGridColumn[];
}

/** Keeps actions, selection, hidden definitions and concurrency values out of row details. */
export function isDataGridMobileDataColumn(column: CompiledDataGridColumn): boolean
{
    return !column.hidden && column.kind !== "hidden" && column.kind !== "action" && column.kind !== "selection" && column.definition?.Is_Visible !== false && column.definition?.Is_Row_Version !== true;
}

/** Keeps display ordering out of the preview without changing the table or full details. */
export function selectDataGridMobileColumns(columns: readonly CompiledDataGridColumn[]): DataGridMobileColumns
{
    const fields = columns.filter((column) => isDataGridMobileDataColumn(column) && !/display_?order$/i.test(column.definition?.Field_Name ?? column.propertyName) && column.displayName.trim().toLowerCase() !== "display order");
    const heading = fields.find((column) => column.kind === "text" || column.kind === "link") ?? fields[0];

    return { heading, summary: fields.filter((column) => column !== heading).slice(0, 3) };
}
