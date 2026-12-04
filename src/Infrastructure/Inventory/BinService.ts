import axios from "axios";
import { apiClient } from "@/Infrastructure/Api/Index";
import { OperationResultError, operationResult, type OperationResult } from "@/Infrastructure/Api/OperationResult";
import type {
    BinDetails,
    BinDetailsResult,
    BinSavePayload,
    DropdownLookupRow,
} from "@/Domain/Inventory/BinModel";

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
    readonly BIN_Master?: readonly SaveRow[];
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

    const rawCol1 = getVal("Col1", "Code", "WH_Code", "Warehouse_Code", "ID");
    const rawCol2 = getVal("Col2", "Name", "WH_Name", "Warehouse_Name", "Text", "Description");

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

export function parseBinDetailsRow(row: unknown, lenient = false): BinDetails | null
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

    const rawName = getVal("BIN_Name", "Bin_Name", "BinName", "Name", "Description");
    const rawCode = getVal("BIN_Code", "Bin_Code", "BinCode", "ID", "Code");
    const rawWhCode = getVal("BIN_WH_Code", "Bin_WH_Code", "BinWHCode", "WH_Code", "Warehouse_Code", "WarehouseCode");
    const rawActive = getVal("BIN_Is_Active", "Bin_Is_Active", "Is_Active", "IsActive", "Active");

    if (!lenient && rawName === undefined && rawWhCode === undefined)
    {
        return null;
    }

    const binName = parseString(rawName, "");
    const binCode = parseNumber(rawCode) ?? undefined;
    const binWhCode = parseNumber(rawWhCode) ?? 0;
    const binIsActive = parseBoolean(rawActive, true);

    return {
        BIN_Code: binCode,
        BIN_Name: binName,
        BIN_WH_Code: binWhCode,
        BIN_Is_Active: binIsActive,
    };
}

export function extractBinDetailsResultFromTables(
    tables?: Record<string, readonly unknown[] | undefined> | null,
): BinDetailsResult
{
    if (!tables || typeof tables !== "object")
    {
        return {
            details: null,
            inactiveWarehouses: [],
        };
    }

    // 1. Inactive Warehouses lookup (Result Set 0: Warehouse_Dropdown_Inactive)
    let inactiveWarehouses: readonly DropdownLookupRow[] = [];
    const inactiveTableNames = [
        "Warehouse_Dropdown_Inactive",
        "Warehouse_Inactive",
        "Inactive_Warehouses",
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
                inactiveWarehouses = parsed;
                break;
            }
        }
    }

    // If not found by named tables, look for any table with Col1 / Col2 rows that don't have BIN_Name
    if (inactiveWarehouses.length === 0)
    {
        for (const [ key, rows ] of Object.entries(tables))
        {
            if (Array.isArray(rows) && rows.length > 0 && !key.toLowerCase().includes("bin"))
            {
                const first = rows[0] as Record<string, unknown> | undefined;
                if (first && (first.Col1 !== undefined || first.col1 !== undefined))
                {
                    const parsed = rows.map(parseDropdownLookupRow).filter((r): r is DropdownLookupRow => r !== null);
                    if (parsed.length > 0)
                    {
                        inactiveWarehouses = parsed;
                        break;
                    }
                }
            }
        }
    }

    // 2. BIN Details (Result Set 1: BIN_Master_Details)
    let details: BinDetails | null = null;
    const detailTableNames = [
        "BIN_Master_Details",
        "BIN_Master",
        "Bin_Master_Details",
        "Bin_Details",
        "BinDetails",
        "Table1",
    ];

    for (const name of detailTableNames)
    {
        const rows = tables[name];
        if (Array.isArray(rows) && rows.length > 0)
        {
            const parsed = parseBinDetailsRow(rows[0]);
            if (parsed)
            {
                details = parsed;
                break;
            }
        }
    }

    // If not found by named tables, scan all tables for a row containing BIN fields
    if (!details)
    {
        for (const rows of Object.values(tables))
        {
            if (Array.isArray(rows))
            {
                for (const row of rows)
                {
                    const parsed = parseBinDetailsRow(row);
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
        inactiveWarehouses,
    };
}

export function getBinApiError(error: unknown, fallback: string): Error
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

export const binService = {
    /** Loads active warehouses for dropdown (GET /api/Dropdown/Inventory/Warehouse/Active) */
    async getActiveWarehouses(signal?: AbortSignal): Promise<readonly DropdownLookupRow[]>
    {
        const response = await apiClient.get<ApiEnvelope<Record<string, readonly unknown[] | undefined>>>(
            "/api/Dropdown/Inventory/Warehouse/Active",
            { signal },
        );

        const tables = response.data.tables;
        if (tables)
        {
            const firstTable = Object.values(tables)[0];
            if (Array.isArray(firstTable))
            {
                return firstTable.map(parseDropdownLookupRow).filter((r): r is DropdownLookupRow => r !== null);
            }
        }
        return [];
    },

    /** Loads BIN details and inactive warehouses for editing (GET /api/Inventory/BIN-Master/Details) */
    async getDetails(binCode: number, signal?: AbortSignal): Promise<BinDetailsResult>
    {
        const response = await apiClient.get<ApiEnvelope<Record<string, readonly unknown[] | undefined>>>(
            "/api/Inventory/BIN-Master/Details",
            {
                params: { QString1: binCode },
                signal,
            },
        );

        const raw = response.data;
        const tables = raw?.tables ?? (Array.isArray(raw) ? { Table0: raw } : raw as unknown as Record<string, readonly unknown[]> | undefined);
        return extractBinDetailsResultFromTables(tables);
    },

    /** Saves or updates a BIN master record (POST /api/Inventory/BIN-Master/Save) */
    async save(payload: BinSavePayload): Promise<OperationResult>
    {
        try
        {
            const response = await apiClient.post<ApiEnvelope<SaveTables>>(
                "/api/Inventory/BIN-Master/Save",
                payload,
            );

            const row = response.data.tables?.BIN_Master?.[0]
                ?? (response.data.tables ? Object.values(response.data.tables).flatMap((r) => r ?? [])[0] : undefined);

            const value = row?.ReturnVal ?? response.data.outputParameters?.ResultVal;
            const message = row?.ReturnMessage ?? response.data.outputParameters?.ResultMessage;
            const type = row?.ReturnType ?? response.data.outputParameters?.ResultType;

            if (typeof value !== "number" || value < 1)
            {
                const validation = response.data.errors?.map((item) => item.message?.trim()).filter(Boolean).join(" ");
                throw new OperationResultError(
                    operationResult(
                        safeMessage(message || validation || response.data.message, "The BIN could not be saved."),
                        type,
                        0,
                    ),
                );
            }

            return operationResult(
                safeMessage(message, "BIN saved successfully."),
                type,
                value,
            );
        }
        catch (error)
        {
            throw getBinApiError(error, "Could not save BIN.");
        }
    },
};
