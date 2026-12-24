import { isDataGridCodeForAction, resolveDataGridCode } from "@/Domain/DataGrid/DataGridColumns";
import type { DataGridConfiguration, DataGridResult, DataGridRow } from "@/Domain/DataGrid/DataGridModel";
import { apiClient } from "@/Infrastructure/Api/Index";

interface GridMetadataRow
{
    readonly DataGrid_QString?: string;
    readonly DataGrid_Settings_JSON?: string;
    readonly DataGrid_DropDowns_JSON?: string;
    readonly DataGrid_Selected_DropDown_Value?: number;
    readonly DataGrid_Selected_Button_Click?: number;
    readonly DataGrid_Frozen_Cols?: number | null;
    readonly DataGrid_Columns_JSON?: string;
}

interface ExecuteRow
{
    readonly DataGrid_QString?: string;
    readonly DataGrid_Rows_JSON?: string;
    readonly DataGrid_Row_Count?: number;
}

interface GridEnvelope<TRow>
{
    readonly tables?: Readonly<Record<string, readonly TRow[] | undefined>>;
}

/** The API names the table after its procedure. */
function firstRow<TRow>(envelope: GridEnvelope<TRow>, name: string): TRow | undefined
{
    const tables = envelope.tables;
    return (tables?.[`sp_${name}`] ?? tables?.[name])?.[0];
}

interface ColumnMetadata
{
    readonly Ordinal: number;
    readonly Field: string;
}

interface GridSettings
{
    readonly DataGrid_QString?: string;
    readonly DataGrid_Page_Heading?: string | null;
    readonly DataGrid_Edit_Route?: string | null;
}

function parseGridSettings(value: unknown): GridSettings
{
    if (typeof value !== "string") throw new Error("UTCLSDMAPI did not return DataGrid_Settings_JSON.");
    let settings: unknown;
    try { settings = JSON.parse(value); }
    catch { throw new Error("UTCLSDMAPI returned invalid DataGrid_Settings_JSON."); }
    if (!settings || typeof settings !== "object" || Array.isArray(settings))
        throw new Error("UTCLSDMAPI returned invalid DataGrid_Settings_JSON.");
    return settings as GridSettings;
}

function parseJsonArray(value: unknown, field: string): unknown[]
{
    if (typeof value !== "string") throw new Error("UTCLSDMAPI did not return " + field + ".");
    let parsed: unknown;
    try { parsed = JSON.parse(value); }
    catch { throw new Error("UTCLSDMAPI returned invalid " + field + "."); }
    if (!Array.isArray(parsed)) throw new Error("UTCLSDMAPI returned invalid " + field + ".");
    return parsed as unknown[];
}

function parseGridRows(value: unknown): readonly DataGridRow[]
{
    return parseJsonArray(value, "DataGrid_Rows_JSON").map((row) =>
    {
        if (!row || typeof row !== "object" || Array.isArray(row))
            throw new Error("UTCLSDMAPI returned an invalid Grid row.");
        return row as DataGridRow;
    });
}

function parseGridColumns(value: unknown): readonly string[]
{
    const metadata = parseJsonArray(value, "DataGrid_Columns_JSON");
    const columns: ColumnMetadata[] = metadata.map((column) =>
    {
        if (!column || typeof column !== "object" || Array.isArray(column))
            throw new Error("UTCLSDMAPI returned invalid Grid column metadata.");
        const field = (column as Partial<ColumnMetadata>).Field;
        const ordinal = (column as Partial<ColumnMetadata>).Ordinal;
        if (typeof field !== "string" || field.trim() === "" || !Number.isInteger(ordinal) || ordinal! < 1)
            throw new Error("UTCLSDMAPI returned invalid Grid column metadata.");
        return { Field: field, Ordinal: ordinal! };
    });
    columns.sort((a, b) => a.Ordinal - b.Ordinal);
    if (new Set(columns.map((column) => column.Field)).size !== columns.length)
        throw new Error("UTCLSDMAPI returned duplicate Grid column names.");
    return columns.map((column) => column.Field);
}

export interface DataGridInitialization
{
    readonly configuration: DataGridConfiguration;
    readonly dropDownValue: number;
    readonly buttonClick: number;
}

function selection(value: unknown, name: string): number
{
    if (typeof value !== "number" || !Number.isInteger(value) || value < 0)
        throw new Error(`UTCLSDMAPI returned an invalid ${name}.`);
    return value;
}

/** Initialization obtains metadata only; Execute is the only row-loading API. */
export const dataGridService = {
    async initialize(menuQString: string, signal?: AbortSignal): Promise<DataGridInitialization>
    {
        resolveDataGridCode(menuQString);
        const response = await apiClient.post<GridEnvelope<GridMetadataRow>>("/api/System/DataGrid/Initialize", {
            ActionQString: menuQString,
            DropDown_Value: -1,
            Button_Click: -1,
        }, { signal });
        const result = firstRow(response.data, "DataGrid_Initialize");
        if (!result) throw new Error("The DataGrid initialization result was not returned by UTCLSDMAPI.");

        const settings = parseGridSettings(result.DataGrid_Settings_JSON);
        const code = result.DataGrid_QString;
        if (typeof code !== "string" || !isDataGridCodeForAction(menuQString, code) || settings.DataGrid_QString !== code)
            throw new Error("The requested DataGrid configuration was not returned by UTCLSDMAPI.");
        const dropdowns = parseJsonArray(result.DataGrid_DropDowns_JSON, "DataGrid_DropDowns_JSON");
        if (dropdowns.length === 0)
            throw new Error("The DataGrid dropdown configuration was not returned by UTCLSDMAPI.");
        const columns = parseGridColumns(result.DataGrid_Columns_JSON);
        if (columns.length === 0) throw new Error("UTCLSDMAPI did not describe any DataGrid columns.");

        const configuration: DataGridConfiguration = {
            code,
            heading: settings.DataGrid_Page_Heading?.trim() || "Data Grid",
            frozenColumns: Math.max(0, Math.min(columns.length, Number(result.DataGrid_Frozen_Cols) || 0)),
            columns,
            editRoute: settings.DataGrid_Edit_Route ?? null,
        };
        return {
            configuration,
            dropDownValue: selection(result.DataGrid_Selected_DropDown_Value, "dropdown selection"),
            buttonClick: selection(result.DataGrid_Selected_Button_Click, "button selection"),
        };
    },
    async execute(menuQString: string, initialization: DataGridInitialization, signal?: AbortSignal): Promise<readonly DataGridRow[]>
    {
        resolveDataGridCode(menuQString);
        const code = initialization.configuration.code;
        if (!isDataGridCodeForAction(menuQString, code))
            throw new Error("The Grid selection does not match its initialization.");
        const response = await apiClient.post<GridEnvelope<ExecuteRow>>("/api/System/DataGrid/Execute", {
            ActionQString: menuQString,
            DropDown_Value: initialization.dropDownValue,
            Button_Click: initialization.buttonClick,
        }, { signal });
        const result = firstRow(response.data, "DataGrid_Execute");
        if (!result) throw new Error("The DataGrid execution result was not returned by UTCLSDMAPI.");
        if (result.DataGrid_QString !== code)
            throw new Error("The requested DataGrid rows were not returned by UTCLSDMAPI.");
        const rows = parseGridRows(result.DataGrid_Rows_JSON);
        if (typeof result.DataGrid_Row_Count !== "number" || result.DataGrid_Row_Count !== rows.length)
            throw new Error("UTCLSDMAPI returned an inconsistent DataGrid row count.");
        return rows;
    },
    async load(menuQString: string, signal?: AbortSignal): Promise<DataGridResult>
    {
        const initialized = await this.initialize(menuQString, signal);
        const rows = await this.execute(menuQString, initialized, signal);
        return { configuration: initialized.configuration, rows };
    },
};
