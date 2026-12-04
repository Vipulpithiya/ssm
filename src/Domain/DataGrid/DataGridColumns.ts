import type { DataGridColumn, DataGridCommandKind, DataGridRow } from "./DataGridModel";

/** Use the SQL alias as the field key; never rename it in a way that loses row keys. */
const prefixes = new Set([
    "ED", "DL", "PR", "RP", "LA", "CA", "CB", "HC", "IV", "FV", "FU", "LINK",
    "DT", "DD", "DM", "DE", "N0", "N2", "N3", "R0", "R2", "R3", "T0", "T2", "T3",
]);

const commands: Record<string, DataGridCommandKind> = {
    ED: "edit", DL: "delete", PR: "print", RP: "reset-password",
};

export function parseDataGridColumn(field: string): DataGridColumn
{
    const separator = field.indexOf("_");
    const candidate = separator > 0 ? field.slice(0, separator).toUpperCase() : "";
    const prefix = prefixes.has(candidate) || /^(?:[RT][023]C[1-5]|[CL]AC[1-5])$/u.test(candidate)
        ? candidate : "LA";
    const heading = prefix === "LA" && candidate !== "LA"
        ? field.replaceAll("_", " ") : field.slice(separator + 1).replaceAll("_", " ");
    const command = commands[prefix] ?? null;
    const number = /^(?:N|R|T)[023](?:C[1-5])?$/u.test(prefix);
    const kind: DataGridColumn["kind"] = command ? "action" : prefix === "HC" ? "hidden"
        : prefix === "CB" ? "checkbox" : prefix === "CA" || prefix.startsWith("CAC") ? "boolean"
            : number ? "number" : ["DT", "DD", "DM", "DE"].includes(prefix) ? "date"
                : ["IV", "FV", "FU"].includes(prefix) ? "image" : prefix === "LINK" ? "link" : "text";
    const decimals = number ? Number(prefix[1]) : null;
    return {
        field,
        heading,
        prefix,
        kind,
        align: kind === "number" ? "Right" : kind === "boolean" || kind === "action" || kind === "checkbox" ? "Center" : "Left",
        decimals,
        total: prefix.startsWith("T") && number,
        command,
    };
}

/** SQL ResultSet metadata is preferred, so empty grids can still show their columns. */
export function dataGridColumns(rows: readonly DataGridRow[], declaredFields: readonly string[] = []): readonly DataGridColumn[]
{
    const fields = declaredFields.length > 0 ? declaredFields : Object.keys(rows[0] ?? {});
    return [...new Set(fields)].map(parseDataGridColumn);
}

export function integerRecordKey(value: unknown): string | null
{
    const key = typeof value === "number" || typeof value === "string" ? String(value) : "";
    return /^[1-9]\d*$/u.test(key) && Number(key) <= 2147483647 ? key : null;
}

/** Grid IDs are configuration keys, not numbers to translate. */
export function resolveDataGridCode(menuQString: string): string
{
    if (!menuQString.trim() || menuQString.length > 11) throw new Error("Invalid DataGrid QString.");
    return menuQString;
}

export function isDataGridCodeForAction(actionQString: string, returnedQString: string): boolean
{
    return resolveDataGridCode(actionQString) === returnedQString;
}
