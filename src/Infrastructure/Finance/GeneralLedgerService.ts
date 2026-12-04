import axios from "axios";
import { apiClient } from "@/Infrastructure/Api/Index";
import { OperationResultError, operationResult, type OperationResult } from "@/Infrastructure/Api/OperationResult";
import type {
    FinanceGroupDropdownRow,
    GeneralLedgerDetails,
    GeneralLedgerDetailsResult,
    GeneralLedgerSavePayload,
} from "@/Domain/Finance/GeneralLedgerModel";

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

interface DropdownTables
{
    readonly Finance_Group_Master_Dropdown_Active?: readonly FinanceGroupDropdownRow[];
    readonly [key: string]: readonly FinanceGroupDropdownRow[] | undefined;
}

interface DetailsTables
{
    readonly Finance_Group_Master_Dropdown_Inactive?: readonly FinanceGroupDropdownRow[];
    readonly GL_Master_Details?: readonly GeneralLedgerDetails[];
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
    readonly GL_Master?: readonly SaveRow[];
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

export function getGeneralLedgerApiError(error: unknown, fallback: string): Error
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

export const generalLedgerService = {
    /** Loads active finance groups for the group dropdown */
    async getActiveGroups(signal?: AbortSignal): Promise<readonly FinanceGroupDropdownRow[]>
    {
        const response = await apiClient.get<ApiEnvelope<DropdownTables>>(
            "/api/Dropdown/Finance/Group/Active",
            { signal },
        );

        const tables = response.data.tables;
        if (tables?.Finance_Group_Master_Dropdown_Active && Array.isArray(tables.Finance_Group_Master_Dropdown_Active))
        {
            return tables.Finance_Group_Master_Dropdown_Active;
        }

        if (tables)
        {
            const firstTable = Object.values(tables)[0];
            if (Array.isArray(firstTable))
            {
                return firstTable as readonly FinanceGroupDropdownRow[];
            }
        }

        return [];
    },

    /** Loads GL account details and inactive groups for editing */
    async getDetails(glCode: number, signal?: AbortSignal): Promise<GeneralLedgerDetailsResult>
    {
        const response = await apiClient.get<ApiEnvelope<DetailsTables>>(
            "/api/Finance/GL-Master/Details",
            {
                params: { QString1: glCode },
                signal,
            },
        );

        const tables = response.data.tables;
        const inactiveGroups = tables?.Finance_Group_Master_Dropdown_Inactive ?? [];
        const details = tables?.GL_Master_Details?.[0] ?? null;

        return {
            inactiveGroups: Array.isArray(inactiveGroups) ? inactiveGroups : [],
            details,
        };
    },

    /** Saves or updates a GL master record */
    async save(payload: GeneralLedgerSavePayload): Promise<OperationResult>
    {
        try
        {
            const response = await apiClient.post<ApiEnvelope<SaveTables>>(
                "/api/Finance/GL-Master/Save",
                payload,
            );

            const row = response.data.tables?.GL_Master?.[0]
                ?? (response.data.tables ? Object.values(response.data.tables).flatMap((r) => r ?? [])[0] : undefined);

            const value = row?.ReturnVal ?? response.data.outputParameters?.ResultVal;
            const message = row?.ReturnMessage ?? response.data.outputParameters?.ResultMessage;
            const type = row?.ReturnType ?? response.data.outputParameters?.ResultType;

            if (typeof value !== "number" || value < 1)
            {
                const validation = response.data.errors?.map((item) => item.message?.trim()).filter(Boolean).join(" ");
                throw new OperationResultError(
                    operationResult(
                        safeMessage(message || validation || response.data.message, "The GL account could not be saved."),
                        type,
                        0,
                    ),
                );
            }

            return operationResult(
                safeMessage(message, "GL account saved successfully."),
                type,
                value,
            );
        }
        catch (error)
        {
            throw getGeneralLedgerApiError(error, "Could not save General Ledger account.");
        }
    },
};
