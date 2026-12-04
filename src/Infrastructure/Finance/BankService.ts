import axios from "axios";
import { apiClient } from "@/Infrastructure/Api/Index";
import { OperationResultError, operationResult, type OperationResult } from "@/Infrastructure/Api/OperationResult";
import type {
    BankDetails,
    BankDetailsResult,
    BankSavePayload,
} from "@/Domain/Finance/BankModel";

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
    readonly Bank_Master_Details?: readonly BankDetails[];
    readonly Bank_Master?: readonly BankDetails[];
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
    readonly Bank_Master?: readonly SaveRow[];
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

export function parseBankDetailsRow(row: unknown, lenient = false): BankDetails | null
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

    const rawName = getVal("SL_Name", "Bank_Name", "Account_Name", "SL_Account_Name", "Sub_Ledger_Name", "Name");
    const rawId = getVal("SL_ID", "Bank_ID", "ID", "Code");
    const rawActive = getVal("SL_Is_Active", "Is_Active", "IsActive", "Active");
    const rawIfsc = getVal("SL_IFSC_Code", "IFSC_Code", "IFSC", "IfscCode", "Ifsc");
    const rawAccountNo = getVal("SL_Account_No", "Account_No", "AccountNo", "Account_Number", "AccountNumber");

    if (!lenient && rawName === undefined && rawId === undefined)
    {
        return null;
    }

    const slName = typeof rawName === "string" ? rawName : rawName !== undefined && rawName !== null ? String(rawName) : "";
    const slIfscCode = typeof rawIfsc === "string" ? rawIfsc : rawIfsc !== undefined && rawIfsc !== null ? String(rawIfsc) : "";
    const slAccountNo = typeof rawAccountNo === "string" ? rawAccountNo : rawAccountNo !== undefined && rawAccountNo !== null ? String(rawAccountNo) : "";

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
        SL_Is_Active: slIsActive,
        SL_IFSC_Code: slIfscCode,
        SL_Account_No: slAccountNo,
    };
}

export function extractBankDetailsFromTables(tables?: Record<string, readonly unknown[] | undefined> | null): BankDetails | null
{
    if (!tables || typeof tables !== "object")
    {
        return null;
    }

    // 1. Priority table names
    const priorityTableNames = [
        "Bank_Master_Details",
        "Bank_Master",
        "Bank_Details",
        "BankDetails",
        "Sub_Ledger_Details",
        "Sub_Ledger",
        "SubLedger_Details",
        "SubLedger",
    ];

    for (const tableName of priorityTableNames)
    {
        const rows = tables[tableName];
        if (Array.isArray(rows) && rows.length > 0)
        {
            const parsed = parseBankDetailsRow(rows[0]);
            if (parsed)
            {
                return parsed;
            }
        }
    }

    // 2. Scan all tables for a row containing Bank/Subledger fields (SL_Name, Bank_Name, etc.)
    for (const rows of Object.values(tables))
    {
        if (Array.isArray(rows))
        {
            for (const row of rows)
            {
                const parsed = parseBankDetailsRow(row);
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
            const parsed = parseBankDetailsRow(rows[0], true);
            if (parsed)
            {
                return parsed;
            }
        }
    }

    return null;
}

export function getBankApiError(error: unknown, fallback: string): Error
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

export const bankService = {
    /** Loads Bank account details for editing */
    async getDetails(slId: number, signal?: AbortSignal): Promise<BankDetailsResult>
    {
        const response = await apiClient.get<ApiEnvelope<DetailsTables>>(
            "/api/Finance/Bank-Master/Details",
            {
                params: { QString1: slId },
                signal,
            },
        );

        const raw = response.data;
        const tables = raw?.tables ?? (Array.isArray(raw) ? { Table0: raw } : raw as unknown as Record<string, readonly unknown[]> | undefined);
        const details = extractBankDetailsFromTables(tables);

        return {
            details,
        };
    },

    /** Saves or updates a Bank master record */
    async save(payload: BankSavePayload): Promise<OperationResult>
    {
        try
        {
            const response = await apiClient.post<ApiEnvelope<SaveTables>>(
                "/api/Finance/Bank-Master/Save",
                payload,
            );

            const row = response.data.tables?.Bank_Master?.[0]
                ?? (response.data.tables ? Object.values(response.data.tables).flatMap((r) => r ?? [])[0] : undefined);

            const value = row?.ReturnVal ?? response.data.outputParameters?.ResultVal;
            const message = row?.ReturnMessage ?? response.data.outputParameters?.ResultMessage;
            const type = row?.ReturnType ?? response.data.outputParameters?.ResultType;

            if (typeof value !== "number" || value < 1)
            {
                const validation = response.data.errors?.map((item) => item.message?.trim()).filter(Boolean).join(" ");
                throw new OperationResultError(
                    operationResult(
                        safeMessage(message || validation || response.data.message, "The bank account could not be saved."),
                        type,
                        0,
                    ),
                );
            }

            return operationResult(
                safeMessage(message, "Bank account saved successfully."),
                type,
                value,
            );
        }
        catch (error)
        {
            throw getBankApiError(error, "Could not save Bank account.");
        }
    },
};
