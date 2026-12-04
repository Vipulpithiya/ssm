import axios from "axios";
import { apiClient } from "@/Infrastructure/Api/Index";
import { OperationResultError, operationResult, type OperationResult } from "@/Infrastructure/Api/OperationResult";
import type {
    FinanceGLDropdownRow,
    SubLedgerDetails,
    SubLedgerDetailsResult,
    SubLedgerSavePayload,
} from "@/Domain/Finance/SubLedgerModel";

interface ApiEnvelope<TTables>
{
    readonly tables?: TTables;
    readonly outputParameters?: {
        readonly ResultVal?: number | null;
        readonly ResultType?: string | null;
        readonly ResultMessage?: string | null;
        readonly ReturnVal?: number | null;
        readonly ReturnType?: string | null;
        readonly ReturnMessage?: string | null;
    };
    readonly errors?: readonly { readonly message?: string | null }[];
    readonly message?: string | null;
}

interface DropdownTables
{
    readonly Finance_GL_Master_Dropdown_Active?: readonly FinanceGLDropdownRow[];
    readonly [key: string]: readonly unknown[] | undefined;
}

interface DetailsTables
{
    readonly Finance_GL_Master_Dropdown_Inactive?: readonly FinanceGLDropdownRow[];
    readonly SL_Master_Others_Details?: readonly SubLedgerDetails[];
    readonly [key: string]: readonly unknown[] | undefined;
}

interface SaveRow
{
    readonly ReturnVal?: number | null;
    readonly ReturnType?: string | null;
    readonly ReturnMessage?: string | null;
    readonly ResultVal?: number | null;
    readonly ResultType?: string | null;
    readonly ResultMessage?: string | null;
}

interface SaveTables
{
    readonly SL_Master_Others?: readonly SaveRow[];
    readonly SL_Master_Others_Save?: readonly SaveRow[];
    readonly [key: string]: readonly SaveRow[] | undefined;
}

/** Never surface raw SQL internals or server exceptions to users. */
function safeMessage(value: unknown, fallback: string): string
{
    const text = typeof value === "string" ? value.trim() : "";
    return text && !/\b(sql|procedure|constraint|database|stack trace|insert fails|nvarchar|exception)\b/iu.test(text)
        ? text
        : fallback;
}

export function parseGLDropdownRow(raw: unknown): FinanceGLDropdownRow | null
{
    if (!raw || typeof raw !== "object")
    {
        return null;
    }

    const row = raw as Record<string, unknown>;
    const col1 = row.Col1 ?? row.Code ?? row.GL_Code ?? row.GLCode ?? row.value;
    const col2 = row.Col2 ?? row.Name ?? row.GL_Name ?? row.GLName ?? row.text;

    const code = typeof col1 === "number" ? col1 : typeof col1 === "string" ? Number.parseInt(col1, 10) : null;
    const name = typeof col2 === "string" ? col2 : col2 !== undefined && col2 !== null ? String(col2) : "";

    if (code === null || Number.isNaN(code))
    {
        return null;
    }

    return { Col1: code, Col2: name };
}

export function parseSubLedgerDetailsRow(raw: unknown, lenient = false): SubLedgerDetails | null
{
    if (!raw || typeof raw !== "object")
    {
        return null;
    }

    const row = raw as Record<string, unknown>;

    const getVal = (...keys: string[]): unknown =>
    {
        for (const key of keys)
        {
            if (row[key] !== undefined && row[key] !== null)
            {
                return row[key];
            }
        }
        return undefined;
    };

    const rawName = getVal("SL_Name", "Sub_Ledger_Name", "Name", "SL_Account_Name");
    const rawGLCode = getVal("SL_GL_Code", "GL_Code", "GLCode", "General_Ledger_Code");
    const rawId = getVal("SL_ID", "ID", "Code");
    const rawActive = getVal("SL_Is_Active", "Is_Active", "IsActive", "Active");

    if (!lenient && rawName === undefined && rawId === undefined && rawGLCode === undefined)
    {
        return null;
    }

    const slName = typeof rawName === "string" ? rawName : rawName !== undefined && rawName !== null ? String(rawName) : "";
    const glCodeNum = typeof rawGLCode === "number" ? rawGLCode : typeof rawGLCode === "string" ? Number.parseInt(rawGLCode, 10) : 0;
    const slGLCode = Number.isNaN(glCodeNum) ? 0 : glCodeNum;

    let slIsActive = true;
    if (typeof rawActive === "boolean")
    {
        slIsActive = rawActive;
    }
    else if (typeof rawActive === "number")
    {
        slIsActive = rawActive === 1;
    }
    else if (typeof rawActive === "string")
    {
        slIsActive = rawActive.toLowerCase() === "true" || rawActive === "1";
    }

    const slId = typeof rawId === "number" ? rawId : typeof rawId === "string" && Number.isInteger(Number(rawId)) ? Number(rawId) : undefined;

    return {
        SL_ID: slId,
        SL_Name: slName,
        SL_GL_Code: slGLCode,
        SL_Is_Active: slIsActive,
    };
}

export function extractSubLedgerDetailsFromTables(tables?: Record<string, readonly unknown[] | undefined> | null): SubLedgerDetails | null
{
    if (!tables || typeof tables !== "object")
    {
        return null;
    }

    const priorityTableNames = [
        "SL_Master_Others_Details",
        "SL_Master_Others",
        "Sub_Ledger_Details",
        "SubLedger_Details",
        "SubLedgerDetails",
        "SubLedger",
    ];

    for (const tableName of priorityTableNames)
    {
        const rows = tables[tableName];
        if (Array.isArray(rows) && rows.length > 0)
        {
            const parsed = parseSubLedgerDetailsRow(rows[0]);
            if (parsed)
            {
                return parsed;
            }
        }
    }

    // Fallback: look through all tables starting with the last/second table
    const tableEntries = Object.entries(tables);
    for (const [ tableName, rows ] of tableEntries)
    {
        if (tableName.toLowerCase().includes("dropdown") || tableName.toLowerCase().includes("inactive"))
        {
            continue;
        }
        if (Array.isArray(rows) && rows.length > 0)
        {
            const parsed = parseSubLedgerDetailsRow(rows[0]);
            if (parsed)
            {
                return parsed;
            }
        }
    }

    return null;
}

export function getSubLedgerApiError(error: unknown, fallback: string): Error
{
    if (error instanceof OperationResultError)
    {
        return error;
    }

    if (axios.isAxiosError(error))
    {
        const payload = error.response?.data as {
            readonly errors?: readonly { readonly message?: string | null }[];
            readonly message?: string | null;
            readonly tables?: Record<string, readonly SaveRow[] | undefined>;
            readonly outputParameters?: {
                readonly ResultMessage?: string | null;
                readonly ReturnMessage?: string | null;
            };
        } | undefined;

        const validation = payload?.errors?.map((item) => item.message?.trim()).filter(Boolean).join(" ");
        const resultRow = payload?.tables && Object.values(payload.tables).flatMap((rows) => rows ?? [])[0];
        const message = safeMessage(
            resultRow?.ReturnMessage || resultRow?.ResultMessage || payload?.outputParameters?.ReturnMessage || payload?.outputParameters?.ResultMessage || validation || payload?.message,
            fallback,
        );

        return new OperationResultError(operationResult(message, resultRow?.ReturnType || resultRow?.ResultType, 0));
    }

    return error instanceof Error ? new Error(safeMessage(error.message, fallback)) : new Error(fallback);
}

export const subLedgerService = {
    /** Loads active General Ledgers for the dropdown lookup */
    async getActiveGL(signal?: AbortSignal): Promise<readonly FinanceGLDropdownRow[]>
    {
        const response = await apiClient.get<ApiEnvelope<DropdownTables>>(
            "/api/Dropdown/Finance/GL/Active",
            { signal },
        );

        const tables = response.data.tables;
        if (tables?.Finance_GL_Master_Dropdown_Active && Array.isArray(tables.Finance_GL_Master_Dropdown_Active))
        {
            return tables.Finance_GL_Master_Dropdown_Active
                .map(parseGLDropdownRow)
                .filter((r): r is FinanceGLDropdownRow => r !== null);
        }

        if (tables)
        {
            const firstTable = Object.values(tables)[0];
            if (Array.isArray(firstTable))
            {
                return firstTable
                    .map(parseGLDropdownRow)
                    .filter((r): r is FinanceGLDropdownRow => r !== null);
            }
        }

        return [];
    },

    /** Loads SL account details and any inactive GL references for editing */
    async getDetails(slId: number, signal?: AbortSignal): Promise<SubLedgerDetailsResult>
    {
        const response = await apiClient.get<ApiEnvelope<DetailsTables>>(
            "/api/Finance/SL-Master-Others/Details",
            {
                params: { QString1: slId },
                signal,
            },
        );

        const tables = response.data.tables;

        // Inactive GLs (Result Set 0)
        let inactiveGLs: readonly FinanceGLDropdownRow[] = [];
        if (tables?.Finance_GL_Master_Dropdown_Inactive && Array.isArray(tables.Finance_GL_Master_Dropdown_Inactive))
        {
            inactiveGLs = tables.Finance_GL_Master_Dropdown_Inactive
                .map(parseGLDropdownRow)
                .filter((r): r is FinanceGLDropdownRow => r !== null);
        }
        else if (tables)
        {
            // Look for inactive dropdown in tables
            const inactiveTable = Object.entries(tables).find(([ key ]) => key.toLowerCase().includes("inactive"))?.[1]
                ?? Object.values(tables)[0];
            if (Array.isArray(inactiveTable))
            {
                inactiveGLs = inactiveTable
                    .map(parseGLDropdownRow)
                    .filter((r): r is FinanceGLDropdownRow => r !== null);
            }
        }

        const details = extractSubLedgerDetailsFromTables(tables as Record<string, readonly unknown[] | undefined>);

        return {
            inactiveGLs,
            details,
        };
    },

    /** Saves or updates a Sub Ledger master record */
    async save(payload: SubLedgerSavePayload): Promise<OperationResult>
    {
        try
        {
            const response = await apiClient.post<ApiEnvelope<SaveTables>>(
                "/api/Finance/SL-Master-Others/Save",
                payload,
            );

            const row = response.data.tables?.SL_Master_Others?.[0]
                ?? response.data.tables?.SL_Master_Others_Save?.[0]
                ?? (response.data.tables ? Object.values(response.data.tables).flatMap((r) => r ?? [])[0] : undefined);

            const value = row?.ReturnVal ?? row?.ResultVal ?? response.data.outputParameters?.ReturnVal ?? response.data.outputParameters?.ResultVal;
            const message = row?.ReturnMessage ?? row?.ResultMessage ?? response.data.outputParameters?.ReturnMessage ?? response.data.outputParameters?.ResultMessage;
            const type = row?.ReturnType ?? row?.ResultType ?? response.data.outputParameters?.ReturnType ?? response.data.outputParameters?.ResultType;

            if (typeof value !== "number" || value < 1)
            {
                const validation = response.data.errors?.map((item) => item.message?.trim()).filter(Boolean).join(" ");
                throw new OperationResultError(
                    operationResult(
                        safeMessage(message || validation || response.data.message, "The Sub Ledger account could not be saved."),
                        type,
                        0,
                    ),
                );
            }

            return operationResult(
                safeMessage(message, "Sub Ledger account saved successfully."),
                type,
                value,
            );
        }
        catch (error)
        {
            throw getSubLedgerApiError(error, "Could not save Sub Ledger account.");
        }
    },
};
