import axios from "axios";
import { apiClient } from "@/Infrastructure/Api/Index";
import { OperationResultError, operationResult, type OperationResult } from "@/Infrastructure/Api/OperationResult";
import type {
    DropdownLookupRow,
    GroupDetails,
    GroupDetailsResult,
    GroupSavePayload,
} from "@/Domain/Inventory/GroupModel";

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
    readonly Group_Master?: readonly SaveRow[];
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

    const rawCol1 = getVal("Col1", "Code", "Category_Code", "ID");
    const rawCol2 = getVal("Col2", "Name", "Category_Name", "Text", "Description");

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

export function parseGroupDetailsRow(row: unknown, lenient = false): GroupDetails | null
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

    const rawName = getVal("Group_Name", "GroupName", "Name", "Description");
    const rawCode = getVal("Group_Code", "GroupCode", "ID", "Code");
    const rawCategoryCode = getVal("Group_Category_Code", "GroupCategoryCode", "Category_Code", "CategoryCode", "Cat_Code");
    const rawActive = getVal("Group_Is_Active", "GroupIsActive", "Is_Active", "IsActive", "Active");

    if (!lenient && rawName === undefined && rawCategoryCode === undefined)
    {
        return null;
    }

    const groupName = parseString(rawName, "");
    const groupCode = parseNumber(rawCode) ?? undefined;
    const groupCategoryCode = parseNumber(rawCategoryCode) ?? 0;
    const groupIsActive = parseBoolean(rawActive, true);

    return {
        Group_Code: groupCode,
        Group_Name: groupName,
        Group_Category_Code: groupCategoryCode,
        Group_Is_Active: groupIsActive,
    };
}

export function extractGroupDetailsResultFromTables(
    tables?: Record<string, readonly unknown[] | undefined> | null,
): GroupDetailsResult
{
    if (!tables || typeof tables !== "object")
    {
        return {
            details: null,
            inactiveCategories: [],
        };
    }

    // 1. Inactive Categories lookup (Result Set 0: Category_Master_Dropdown_Inactive)
    let inactiveCategories: readonly DropdownLookupRow[] = [];
    const inactiveTableNames = [
        "Category_Master_Dropdown_Inactive",
        "Category_Dropdown_Inactive",
        "Category_Inactive",
        "Inactive_Categories",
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
                inactiveCategories = parsed;
                break;
            }
        }
    }

    // If not found by named tables, look for any table with Col1 / Col2 rows that don't have Group_Name
    if (inactiveCategories.length === 0)
    {
        for (const [ key, rows ] of Object.entries(tables))
        {
            if (Array.isArray(rows) && rows.length > 0 && !key.toLowerCase().includes("group"))
            {
                const first = rows[0] as Record<string, unknown> | undefined;
                if (first && (first.Col1 !== undefined || first.col1 !== undefined))
                {
                    const parsed = rows.map(parseDropdownLookupRow).filter((r): r is DropdownLookupRow => r !== null);
                    if (parsed.length > 0)
                    {
                        inactiveCategories = parsed;
                        break;
                    }
                }
            }
        }
    }

    // 2. Group Details (Result Set 1: Group_Master_Details)
    let details: GroupDetails | null = null;
    const detailTableNames = [
        "Group_Master_Details",
        "Group_Master",
        "Group_Details",
        "GroupDetails",
        "Table1",
    ];

    for (const name of detailTableNames)
    {
        const rows = tables[name];
        if (Array.isArray(rows) && rows.length > 0)
        {
            const parsed = parseGroupDetailsRow(rows[0]);
            if (parsed)
            {
                details = parsed;
                break;
            }
        }
    }

    // If not found by named tables, scan all tables for a row containing Group fields
    if (!details)
    {
        for (const rows of Object.values(tables))
        {
            if (Array.isArray(rows))
            {
                for (const row of rows)
                {
                    const parsed = parseGroupDetailsRow(row);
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
        inactiveCategories,
    };
}

export function getGroupApiError(error: unknown, fallback: string): Error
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

export const groupService = {
    /** Loads active categories for dropdown (GET /api/Dropdown/Inventory/Category) */
    async getActiveCategories(signal?: AbortSignal): Promise<readonly DropdownLookupRow[]>
    {
        const response = await apiClient.get<unknown>(
            "/api/Dropdown/Inventory/Category",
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

    /** Loads Group details and inactive categories for editing (GET /api/Inventory/Group-Master/Details) */
    async getDetails(groupCode: number, signal?: AbortSignal): Promise<GroupDetailsResult>
    {
        const response = await apiClient.get<ApiEnvelope<Record<string, readonly unknown[] | undefined>>>(
            "/api/Inventory/Group-Master/Details",
            {
                params: { QString1: groupCode },
                signal,
            },
        );

        const raw = response.data;
        const tables = raw?.tables ?? (Array.isArray(raw) ? { Table0: raw } : raw as unknown as Record<string, readonly unknown[]> | undefined);
        return extractGroupDetailsResultFromTables(tables);
    },

    /** Saves or updates a Group master record (POST /api/Inventory/Group-Master/Save) */
    async save(payload: GroupSavePayload): Promise<OperationResult>
    {
        try
        {
            const response = await apiClient.post<ApiEnvelope<SaveTables>>(
                "/api/Inventory/Group-Master/Save",
                payload,
            );

            const row = response.data.tables?.Group_Master?.[0]
                ?? (response.data.tables ? Object.values(response.data.tables).flatMap((r) => r ?? [])[0] : undefined);

            const value = row?.ReturnVal ?? response.data.outputParameters?.ResultVal;
            const message = row?.ReturnMessage ?? response.data.outputParameters?.ResultMessage;
            const type = row?.ReturnType ?? response.data.outputParameters?.ResultType;

            if (typeof value !== "number" || value < 1)
            {
                const validation = response.data.errors?.map((item) => item.message?.trim()).filter(Boolean).join(" ");
                throw new OperationResultError(
                    operationResult(
                        safeMessage(message || validation || response.data.message, "The Group could not be saved."),
                        type,
                        0,
                    ),
                );
            }

            return operationResult(
                safeMessage(message, "Group saved successfully."),
                type,
                value,
            );
        }
        catch (error)
        {
            throw getGroupApiError(error, "Could not save Group.");
        }
    },
};
