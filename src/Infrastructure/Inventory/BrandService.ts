import axios from "axios";
import { apiClient } from "@/Infrastructure/Api/Index";
import { OperationResultError, operationResult, type OperationResult } from "@/Infrastructure/Api/OperationResult";
import type {
    BrandDetails,
    BrandDetailsResult,
    BrandSavePayload,
} from "@/Domain/Inventory/BrandModel";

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

interface DetailsTables
{
    readonly Brand_Master_Details?: readonly BrandDetails[];
    readonly Brand_Master?: readonly BrandDetails[];
    readonly [key: string]: readonly unknown[] | undefined;
}

interface SaveRow
{
    readonly ReturnVal?: number | null;
    readonly ReturnType?: string | null;
    readonly ReturnMessage?: string | null;
}

interface SaveTables
{
    readonly Brand_Master?: readonly SaveRow[];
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

export function parseBrandDetailsRow(row: unknown, lenient = false): BrandDetails | null
{
    if (!row || typeof row !== "object")
    {
        return null;
    }

    const record = row as Record<string, unknown>;

    // Case-insensitive key lookup helper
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

    const rawName = getVal("Brand_Name", "BrandName", "Name");
    const rawCode = getVal("Brand_Code", "BrandCode", "Brand_ID", "BrandId", "ID", "Code");
    const rawActive = getVal("Brand_Is_Active", "BrandIsActive", "Is_Active", "IsActive", "Active");

    if (!lenient && rawName === undefined && rawCode === undefined)
    {
        return null;
    }

    const brandName = typeof rawName === "string" ? rawName : rawName !== undefined && rawName !== null ? String(rawName) : "";

    let brandIsActive = true;
    if (typeof rawActive === "boolean")
    {
        brandIsActive = rawActive;
    }
    else if (typeof rawActive === "number")
    {
        brandIsActive = rawActive === 1;
    }
    else if (typeof rawActive === "string")
    {
        brandIsActive = rawActive.toLowerCase() === "true" || rawActive === "1";
    }

    const brandCode = typeof rawCode === "number" ? rawCode : typeof rawCode === "string" && Number.isInteger(Number(rawCode)) ? Number(rawCode) : undefined;

    return {
        Brand_Code: brandCode,
        Brand_Name: brandName,
        Brand_Is_Active: brandIsActive,
    };
}

export function extractBrandDetailsFromTables(tables?: Record<string, readonly unknown[] | undefined> | null): BrandDetails | null
{
    if (!tables || typeof tables !== "object")
    {
        return null;
    }

    // 1. Priority table names
    const priorityTableNames = [
        "Brand_Master_Details",
        "Brand_Master",
        "Brand_Details",
        "BrandDetails",
    ];

    for (const tableName of priorityTableNames)
    {
        const rows = tables[tableName];
        if (Array.isArray(rows) && rows.length > 0)
        {
            const parsed = parseBrandDetailsRow(rows[0]);
            if (parsed)
            {
                return parsed;
            }
        }
    }

    // 2. Scan all tables for a row containing Brand fields (Brand_Name, etc.)
    for (const rows of Object.values(tables))
    {
        if (Array.isArray(rows))
        {
            for (const row of rows)
            {
                const parsed = parseBrandDetailsRow(row);
                if (parsed)
                {
                    return parsed;
                }
            }
        }
    }

    // 3. Fallback: If any table has a row, try parsing it leniently
    for (const rows of Object.values(tables))
    {
        if (Array.isArray(rows) && rows.length > 0)
        {
            const parsed = parseBrandDetailsRow(rows[0], true);
            if (parsed)
            {
                return parsed;
            }
        }
    }

    return null;
}

export function getBrandApiError(error: unknown, fallback: string): Error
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

export const brandService = {
    /** Loads Brand details for editing */
    async getDetails(brandCode: number, signal?: AbortSignal): Promise<BrandDetailsResult>
    {
        const response = await apiClient.get<ApiEnvelope<DetailsTables>>(
            "/api/Inventory/Brand-Master/Details",
            {
                params: { QString1: brandCode },
                signal,
            },
        );

        const raw = response.data;
        const tables = raw?.tables ?? (Array.isArray(raw) ? { Table0: raw } : raw as unknown as Record<string, readonly unknown[]> | undefined);
        const details = extractBrandDetailsFromTables(tables);

        return {
            details,
        };
    },

    /** Saves or updates a Brand master record */
    async save(payload: BrandSavePayload): Promise<OperationResult>
    {
        try
        {
            const response = await apiClient.post<ApiEnvelope<SaveTables>>(
                "/api/Inventory/Brand-Master/Save",
                payload,
            );

            const row = response.data.tables?.Brand_Master?.[0]
                ?? (response.data.tables ? Object.values(response.data.tables).flatMap((r) => r ?? [])[0] : undefined);

            const value = row?.ReturnVal ?? response.data.outputParameters?.ResultVal;
            const message = row?.ReturnMessage ?? response.data.outputParameters?.ResultMessage;
            const type = row?.ReturnType ?? response.data.outputParameters?.ResultType;

            if (typeof value !== "number" || value < 1)
            {
                const validation = response.data.errors?.map((item) => item.message?.trim()).filter(Boolean).join(" ");
                throw new OperationResultError(
                    operationResult(
                        safeMessage(message || validation || response.data.message, "The Brand could not be saved."),
                        type,
                        0,
                    ),
                );
            }

            return operationResult(
                safeMessage(message, "Brand saved successfully."),
                type,
                value,
            );
        }
        catch (error)
        {
            throw getBrandApiError(error, "Could not save Brand.");
        }
    },
};
