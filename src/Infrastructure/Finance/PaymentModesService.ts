import axios from "axios";
import { apiClient } from "@/Infrastructure/Api/Index";
import { OperationResultError, operationResult, type OperationResult } from "@/Infrastructure/Api/OperationResult";
import type {
    PaymentModeDetails,
    PaymentModeDetailsResult,
    PaymentModeSavePayload,
} from "@/Domain/Finance/PaymentModesModel";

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
    readonly ReturnVal?: number | null;
    readonly ReturnType?: string | null;
    readonly ReturnMessage?: string | null;
}

interface DetailsTables
{
    readonly Payment_Mode_Master_Details?: readonly PaymentModeDetails[];
    readonly Payment_Mode_Details?: readonly PaymentModeDetails[];
    readonly Payment_Mode_Master?: readonly PaymentModeDetails[];
    readonly Payment_Mode?: readonly PaymentModeDetails[];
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
    readonly Payment_Mode_Master?: readonly SaveRow[];
    readonly Payment_Mode?: readonly SaveRow[];
    readonly [key: string]: readonly SaveRow[] | undefined;
}

/** Never surface raw SQL internals or server exceptions to users. */
export function safeMessage(value: unknown, fallback: string): string
{
    const text = typeof value === "string" ? value.trim() : "";
    return text && !/\b(sql|procedure|constraint|database|stack trace|insert fails|nvarchar|exception)\b/iu.test(text)
        ? text
        : fallback;
}

export function parsePaymentModeDetailsRow(row: unknown, lenient = false): PaymentModeDetails | null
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

    const rawName = getVal("Payment_Mode_Name", "PaymentModeName", "Mode_Name", "Payment_Mode", "Name");
    const rawCode = getVal("Payment_Mode_Code", "PaymentModeCode", "Mode_Code", "Code", "ID");
    const rawActive = getVal("Payment_Mode_Is_Active", "PaymentModeIsActive", "Is_Active", "IsActive", "Active");
    const rawBranchCode = getVal("Payment_Mode_Branch_Code", "PaymentModeBranchCode", "Branch_Code", "BranchCode");

    if (!lenient && rawName === undefined && rawCode === undefined)
    {
        return null;
    }

    const paymentModeName = typeof rawName === "string"
        ? rawName
        : rawName !== undefined && rawName !== null
            ? String(rawName)
            : "";

    let paymentModeIsActive = true;
    if (typeof rawActive === "boolean")
    {
        paymentModeIsActive = rawActive;
    }
    else if (typeof rawActive === "number")
    {
        paymentModeIsActive = rawActive === 1;
    }
    else if (typeof rawActive === "string")
    {
        paymentModeIsActive = rawActive.toLowerCase() === "true" || rawActive === "1";
    }

    const paymentModeCode = typeof rawCode === "number"
        ? rawCode
        : typeof rawCode === "string" && Number.isInteger(Number(rawCode))
            ? Number(rawCode)
            : undefined;

    const paymentModeBranchCode = typeof rawBranchCode === "number"
        ? rawBranchCode
        : typeof rawBranchCode === "string" && Number.isInteger(Number(rawBranchCode))
            ? Number(rawBranchCode)
            : undefined;

    return {
        Payment_Mode_Code: paymentModeCode,
        Payment_Mode_Name: paymentModeName,
        Payment_Mode_Is_Active: paymentModeIsActive,
        Payment_Mode_Branch_Code: paymentModeBranchCode,
    };
}

export function extractPaymentModeDetailsFromTables(
    tables?: Record<string, readonly unknown[] | undefined> | null,
): PaymentModeDetails | null
{
    if (!tables || typeof tables !== "object")
    {
        return null;
    }

    // 1. Priority table names
    const priorityTableNames = [
        "Payment_Mode_Master_Details",
        "Payment_Mode_Details",
        "Payment_Mode_Master",
        "Payment_Mode",
        "PaymentModes",
        "PaymentMode_Details",
        "PaymentModeDetails",
    ];

    for (const tableName of priorityTableNames)
    {
        const rows = tables[tableName];
        if (Array.isArray(rows) && rows.length > 0)
        {
            const parsed = parsePaymentModeDetailsRow(rows[0]);
            if (parsed)
            {
                return parsed;
            }
        }
    }

    // 2. Scan all tables for a row containing Payment Mode fields
    for (const rows of Object.values(tables))
    {
        if (Array.isArray(rows))
        {
            for (const row of rows)
            {
                const parsed = parsePaymentModeDetailsRow(row);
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
            const parsed = parsePaymentModeDetailsRow(rows[0], true);
            if (parsed)
            {
                return parsed;
            }
        }
    }

    return null;
}

export function getPaymentModeApiError(error: unknown, fallback: string): Error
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
            readonly ReturnMessage?: string | null;
            readonly ReturnType?: string | null;
        } | undefined;

        const validation = payload?.errors?.map((item) => item.message?.trim()).filter(Boolean).join(" ");
        const resultRow = payload?.tables && Object.values(payload.tables).flatMap((rows) => rows ?? [])[0];
        const message = safeMessage(
            resultRow?.ReturnMessage || payload?.ReturnMessage || payload?.outputParameters?.ResultMessage || validation || payload?.message,
            fallback,
        );

        return new OperationResultError(operationResult(message, resultRow?.ReturnType ?? payload?.ReturnType, 0));
    }

    return error instanceof Error ? new Error(safeMessage(error.message, fallback)) : new Error(fallback);
}

export const paymentModesService = {
    /** Loads Payment Mode details for editing */
    async getDetails(paymentModeCode: number, signal?: AbortSignal): Promise<PaymentModeDetailsResult>
    {
        const response = await apiClient.get<ApiEnvelope<DetailsTables>>(
            "/api/Finance/Payment-Mode/Details",
            {
                params: { QString1: paymentModeCode },
                signal,
            },
        );

        const raw = response.data;
        const tables = raw?.tables ?? (Array.isArray(raw) ? { Table0: raw } : raw as unknown as Record<string, readonly unknown[]> | undefined);
        const details = extractPaymentModeDetailsFromTables(tables);

        return {
            details,
        };
    },

    /** Saves or updates a Payment Mode record */
    async save(payload: PaymentModeSavePayload): Promise<OperationResult>
    {
        try
        {
            const response = await apiClient.post<ApiEnvelope<SaveTables>>(
                "/api/Finance/Payment-Mode/Save",
                payload,
            );

            const row = response.data.tables?.Payment_Mode?.[0]
                ?? response.data.tables?.Payment_Mode_Master?.[0]
                ?? (response.data.tables ? Object.values(response.data.tables).flatMap((r) => r ?? [])[0] : undefined);

            const value = row?.ReturnVal ?? response.data.outputParameters?.ResultVal ?? response.data.ReturnVal;
            const message = row?.ReturnMessage ?? response.data.outputParameters?.ResultMessage ?? response.data.ReturnMessage;
            const type = row?.ReturnType ?? response.data.outputParameters?.ResultType ?? response.data.ReturnType;

            if (typeof value !== "number" || value < 1)
            {
                const validation = response.data.errors?.map((item) => item.message?.trim()).filter(Boolean).join(" ");
                throw new OperationResultError(
                    operationResult(
                        safeMessage(message || validation || response.data.message, "The payment mode could not be saved."),
                        type,
                        0,
                    ),
                );
            }

            return operationResult(
                safeMessage(message, "Payment Mode saved successfully."),
                type,
                value,
            );
        }
        catch (error)
        {
            throw getPaymentModeApiError(error, "Could not save Payment Mode.");
        }
    },
};
