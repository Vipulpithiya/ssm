import axios from "axios";
import { apiClient } from "@/Infrastructure/Api/Index";
import { OperationResultError, operationResult, type OperationResult } from "@/Infrastructure/Api/OperationResult";
import type {
    DropdownLookupRow,
    SubGroupDetails,
    SubGroupDetailsResult,
    SubGroupSavePayload,
} from "@/Domain/Inventory/SubGroupModel";

interface ApiEnvelope<TTables>
{
    readonly tables?: TTables;
    readonly outputParameters?: {
        readonly ResultVal?: number | null;
        readonly ResultType?: string | null;
        readonly ResultMessage?: string | null;
    };
    readonly errors?: readonly { readonly message?: string | null }[];
    readonly message?: string | null;
}

interface SaveRow
{
    readonly ReturnVal?: number | null;
    readonly ReturnType?: string | null;
    readonly ReturnMessage?: string | null;
}

interface SaveTables
{
    readonly SubGroup_Master?: readonly SaveRow[];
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

function parseBoolean(val: unknown, defaultVal = false): boolean
{
    if (typeof val === "boolean") return val;
    if (typeof val === "number") return val === 1;
    if (typeof val === "string") return val.toLowerCase() === "true" || val === "1";
    return defaultVal;
}

function parseString(val: unknown, defaultVal = ""): string
{
    if (typeof val === "string") return val;
    if (val !== undefined && val !== null) return String(val);
    return defaultVal;
}

function parseNumber(val: unknown, defaultVal: number | null = null): number | null
{
    if (typeof val === "number" && !Number.isNaN(val)) return val;
    if (typeof val === "string" && val.trim() !== "")
    {
        const num = Number(val);
        if (!Number.isNaN(num)) return num;
    }
    return defaultVal;
}

export function parseDropdownLookupRow(row: unknown): DropdownLookupRow | null
{
    if (!row || typeof row !== "object")
    {
        return null;
    }

    const record = row as Record<string, unknown>;

    const getVal = (...keys: string[]): unknown =>
    {
        for (const key of keys)
        {
            if (record[key] !== undefined)
            {
                return record[key];
            }
            const lowerKey = key.toLowerCase();
            for (const [ rk, rv ] of Object.entries(record))
            {
                if (rk.toLowerCase() === lowerKey && rv !== undefined)
                {
                    return rv;
                }
            }
        }
        return undefined;
    };

    const rawCol1 = getVal("Col1", "Code", "Group_Code", "ID");
    const rawCol2 = getVal("Col2", "Name", "Group_Name", "Text", "Description");

    const col1 = parseNumber(rawCol1);
    const col2 = parseString(rawCol2);

    if (col1 === null || !col2)
    {
        return null;
    }

    return {
        Col1: col1,
        Col2: col2,
    };
}

export function parseSubGroupDetailsRow(row: unknown, lenient = false): SubGroupDetails | null
{
    if (!row || typeof row !== "object")
    {
        return null;
    }

    const record = row as Record<string, unknown>;

    const getVal = (...keys: string[]): unknown =>
    {
        for (const key of keys)
        {
            if (record[key] !== undefined)
            {
                return record[key];
            }
            const lowerKey = key.toLowerCase();
            for (const [ rk, rv ] of Object.entries(record))
            {
                if (rk.toLowerCase() === lowerKey && rv !== undefined)
                {
                    return rv;
                }
            }
        }
        return undefined;
    };

    const rawName = getVal("SubGroup_Name", "SubGroupName", "Name", "Description");
    const rawCode = getVal("SubGroup_Code", "SubGroupCode", "ID", "Code");
    const rawGroupCode = getVal("SubGroup_Group_Code", "SubGroupGroupCode", "Group_Code", "GroupCode", "Grp_Code");
    const rawActive = getVal("SubGroup_Is_Active", "SubGroupIsActive", "Is_Active", "IsActive", "Active");

    if (!lenient && rawName === undefined && rawGroupCode === undefined)
    {
        return null;
    }

    const subGroupName = parseString(rawName, "");
    const subGroupCode = parseNumber(rawCode) ?? undefined;
    const subGroupGroupCode = parseNumber(rawGroupCode) ?? 0;
    const subGroupIsActive = parseBoolean(rawActive, true);

    return {
        SubGroup_Code: subGroupCode,
        SubGroup_Name: subGroupName,
        SubGroup_Group_Code: subGroupGroupCode,
        SubGroup_Is_Active: subGroupIsActive,
    };
}

export function extractSubGroupDetailsResultFromTables(
    tables?: Record<string, readonly unknown[] | undefined> | null,
): SubGroupDetailsResult
{
    if (!tables || typeof tables !== "object")
    {
        return {
            details: null,
            inactiveGroups: [],
        };
    }

    // 1. Inactive Groups lookup (Result Set 0: Group_Master_Dropdown_Inactive)
    let inactiveGroups: readonly DropdownLookupRow[] = [];
    const inactiveTableNames = [
        "Group_Master_Dropdown_Inactive",
        "Group_Dropdown_Inactive",
        "Group_Inactive",
        "Inactive_Groups",
        "Table0",
        "Table",
    ];

    for (const name of inactiveTableNames)
    {
        const rows = tables[name];
        if (Array.isArray(rows) && rows.length > 0)
        {
            const parsed = rows.map(parseDropdownLookupRow).filter((r): r is DropdownLookupRow => r !== null);
            if (parsed.length > 0)
            {
                inactiveGroups = parsed;
                break;
            }
        }
    }

    // If not found by named tables, look for any table with Col1 / Col2 rows that don't have SubGroup_Name
    if (inactiveGroups.length === 0)
    {
        for (const [ key, rows ] of Object.entries(tables))
        {
            if (Array.isArray(rows) && rows.length > 0 && !key.toLowerCase().includes("subgroup"))
            {
                const first = rows[0] as Record<string, unknown> | undefined;
                if (first && (first.Col1 !== undefined || first.col1 !== undefined))
                {
                    const parsed = rows.map(parseDropdownLookupRow).filter((r): r is DropdownLookupRow => r !== null);
                    if (parsed.length > 0)
                    {
                        inactiveGroups = parsed;
                        break;
                    }
                }
            }
        }
    }

    // 2. SubGroup Details (Result Set 1: SubGroup_Master_Details)
    let details: SubGroupDetails | null = null;
    const detailTableNames = [
        "SubGroup_Master_Details",
        "SubGroup_Master",
        "SubGroup_Details",
        "SubGroupDetails",
        "Table1",
    ];

    for (const name of detailTableNames)
    {
        const rows = tables[name];
        if (Array.isArray(rows) && rows.length > 0)
        {
            const parsed = parseSubGroupDetailsRow(rows[0]);
            if (parsed)
            {
                details = parsed;
                break;
            }
        }
    }

    // If not found by named tables, scan all tables for a row containing SubGroup fields
    if (!details)
    {
        for (const rows of Object.values(tables))
        {
            if (Array.isArray(rows))
            {
                for (const row of rows)
                {
                    const parsed = parseSubGroupDetailsRow(row);
                    if (parsed)
                    {
                        details = parsed;
                        break;
                    }
                }
                if (details) break;
            }
        }
    }

    return {
        details,
        inactiveGroups,
    };
}

export function getSubGroupApiError(error: unknown, fallback: string): Error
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
            readonly outputParameters?: { readonly ResultMessage?: string | null };
        } | undefined;

        const validation = payload?.errors?.map((item) => item.message?.trim()).filter(Boolean).join(" ");
        const resultRow = payload?.tables && Object.values(payload.tables).flatMap((rows) => rows ?? [])[0];
        const message = safeMessage(
            resultRow?.ReturnMessage || payload?.outputParameters?.ResultMessage || validation || payload?.message,
            fallback,
        );

        return new OperationResultError(operationResult(message, resultRow?.ReturnType, 0));
    }

    return error instanceof Error ? new Error(safeMessage(error.message, fallback)) : new Error(fallback);
}

export const subGroupService = {
    /** Loads active groups for dropdown (GET /api/Dropdown/Inventory/Group/Active) */
    async getActiveGroups(signal?: AbortSignal): Promise<readonly DropdownLookupRow[]>
    {
        const response = await apiClient.get<unknown>(
            "/api/Dropdown/Inventory/Group/Active",
            { signal },
        );

        const data = response.data;
        if (Array.isArray(data))
        {
            return data.map(parseDropdownLookupRow).filter((r): r is DropdownLookupRow => r !== null);
        }

        if (data && typeof data === "object")
        {
            const obj = data as Record<string, unknown>;
            const tables = (obj.tables && typeof obj.tables === "object")
                ? (obj.tables as Record<string, unknown>)
                : obj;

            for (const value of Object.values(tables))
            {
                if (Array.isArray(value) && value.length > 0)
                {
                    const parsed = value.map(parseDropdownLookupRow).filter((r): r is DropdownLookupRow => r !== null);
                    if (parsed.length > 0)
                    {
                        return parsed;
                    }
                }
            }
        }

        return [];
    },

    /** Loads SubGroup details and inactive groups for editing (GET /api/Inventory/SubGroup-Master/Details) */
    async getDetails(subGroupCode: number, signal?: AbortSignal): Promise<SubGroupDetailsResult>
    {
        const response = await apiClient.get<ApiEnvelope<Record<string, readonly unknown[] | undefined>>>(
            "/api/Inventory/SubGroup-Master/Details",
            {
                params: { QString1: subGroupCode },
                signal,
            },
        );

        const raw = response.data;
        const tables = raw?.tables ?? (Array.isArray(raw) ? { Table0: raw } : raw as unknown as Record<string, readonly unknown[]> | undefined);
        return extractSubGroupDetailsResultFromTables(tables);
    },

    /** Saves or updates a SubGroup master record (POST /api/Inventory/SubGroup-Master/Save) */
    async save(payload: SubGroupSavePayload): Promise<OperationResult>
    {
        try
        {
            const response = await apiClient.post<ApiEnvelope<SaveTables>>(
                "/api/Inventory/SubGroup-Master/Save",
                payload,
            );

            const row = response.data.tables?.SubGroup_Master?.[0]
                ?? (response.data.tables ? Object.values(response.data.tables).flatMap((r) => r ?? [])[0] : undefined);

            const value = row?.ReturnVal ?? response.data.outputParameters?.ResultVal;
            const message = row?.ReturnMessage ?? response.data.outputParameters?.ResultMessage;
            const type = row?.ReturnType ?? response.data.outputParameters?.ResultType;

            if (typeof value !== "number" || value < 1)
            {
                const validation = response.data.errors?.map((item) => item.message?.trim()).filter(Boolean).join(" ");
                throw new OperationResultError(
                    operationResult(
                        safeMessage(message || validation || response.data.message, "The SubGroup could not be saved."),
                        type,
                        0,
                    ),
                );
            }

            return operationResult(
                safeMessage(message, "SubGroup saved successfully."),
                type,
                value,
            );
        }
        catch (error)
        {
            throw getSubGroupApiError(error, "Could not save SubGroup.");
        }
    },
};
