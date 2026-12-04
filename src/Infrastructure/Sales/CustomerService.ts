import axios from "axios";
import { apiClient } from "@/Infrastructure/Api/Index";
import { OperationResultError, operationResult, type OperationResult } from "@/Infrastructure/Api/OperationResult";
import type {
    CustomerDetails,
    CustomerDetailsResult,
    CustomerSavePayload,
    DropdownLookupRow,
} from "@/Domain/Sales/CustomerModel";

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
    readonly Customer_Master_Details?: readonly CustomerDetails[];
    readonly Customer_Master?: readonly CustomerDetails[];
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
    readonly Customer_Master?: readonly SaveRow[];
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

export function parseCustomerDetailsRow(row: unknown, lenient = false): CustomerDetails | null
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

    const rawName = getVal("SL_Name", "Customer_Name", "CustomerName", "Name");
    const rawId = getVal("SL_ID", "Customer_ID", "CustomerID", "ID", "Code");

    if (!lenient && rawName === undefined && rawId === undefined)
    {
        return null;
    }

    const slName = parseString(rawName, "");
    const slId = parseNumber(rawId) ?? undefined;
    const slCity = parseString(getVal("SL_City", "City"), "") || null;
    const slIsSupplier = parseBoolean(getVal("SL_Is_Supplier", "Is_Supplier", "IsSupplier"), false);
    const slStateCode = parseNumber(getVal("SL_State_Code", "State_Code", "StateCode"), 0);
    const slIsActive = parseBoolean(getVal("SL_Is_Active", "Is_Active", "IsActive", "Active"), true);
    const slContactPerson = parseString(getVal("SL_Contact_Person", "Contact_Person", "ContactPerson"), "") || null;
    const slEmail = parseString(getVal("SL_Email", "Email"), "") || null;
    const slMobileNo1 = parseString(getVal("SL_Mobile_No1", "Mobile_No1", "MobileNo1", "Mobile_No", "MobileNo"), "") || null;
    const slAddress1 = parseString(getVal("SL_Address1", "Address1"), "") || null;
    const slAddress2 = parseString(getVal("SL_Address2", "Address2"), "") || null;
    const slAddress3 = parseString(getVal("SL_Address3", "Address3"), "") || null;
    const slPin = parseString(getVal("SL_PIN", "PIN", "PinCode", "Pin_Code"), "") || null;
    const slWebSite = parseString(getVal("SL_WebSite", "WebSite", "Website"), "") || null;
    const slGstin = parseString(getVal("SL_GSTIN", "GSTIN", "GstIn", "GST_No"), "") || null;
    const slPanNo = parseString(getVal("SL_PAN_No", "PAN_No", "PanNo", "PAN"), "") || null;
    const slIfscCode = parseString(getVal("SL_IFSC_Code", "IFSC_Code", "IFSC", "IfscCode"), "") || null;
    const slAccountNo = parseString(getVal("SL_Account_No", "Account_No", "AccountNo", "AccountNumber"), "") || null;
    const slIsSmsEnabled = parseBoolean(getVal("SL_Is_SMS_Enabled", "Is_SMS_Enabled", "IsSmsEnabled", "SMSEnabled"), false);
    const slCustomerTypeCode = parseNumber(getVal("SL_Customer_Type_Code", "Customer_Type_Code", "CustomerTypeCode"), 0);
    const slCustomerCreditLimit = parseNumber(getVal("SL_Customer_Credit_Limit", "Customer_Credit_Limit", "Credit_Limit", "CreditLimit"), 0);
    const slCustomerCreditDays = parseNumber(getVal("SL_Customer_Credit_Days", "Customer_Credit_Days", "Credit_Days", "CreditDays"), 0);

    return {
        SL_ID: slId,
        SL_Name: slName,
        SL_City: slCity,
        SL_Is_Supplier: slIsSupplier,
        SL_State_Code: slStateCode,
        SL_Is_Active: slIsActive,
        SL_Contact_Person: slContactPerson,
        SL_Email: slEmail,
        SL_Mobile_No1: slMobileNo1,
        SL_Address1: slAddress1,
        SL_Address2: slAddress2,
        SL_Address3: slAddress3,
        SL_PIN: slPin,
        SL_WebSite: slWebSite,
        SL_GSTIN: slGstin,
        SL_PAN_No: slPanNo,
        SL_IFSC_Code: slIfscCode,
        SL_Account_No: slAccountNo,
        SL_Is_SMS_Enabled: slIsSmsEnabled,
        SL_Customer_Type_Code: slCustomerTypeCode,
        SL_Customer_Credit_Limit: slCustomerCreditLimit,
        SL_Customer_Credit_Days: slCustomerCreditDays,
    };
}

export function extractCustomerDetailsFromTables(tables?: Record<string, readonly unknown[] | undefined> | null): CustomerDetails | null
{
    if (!tables || typeof tables !== "object")
    {
        return null;
    }

    // 1. Priority table names
    const priorityTableNames = [
        "Customer_Master_Details",
        "Customer_Master",
        "Customer_Details",
        "CustomerDetails",
        "Sub_Ledger_Details",
        "Sub_Ledger",
    ];

    for (const tableName of priorityTableNames)
    {
        const rows = tables[tableName];
        if (Array.isArray(rows) && rows.length > 0)
        {
            const parsed = parseCustomerDetailsRow(rows[0]);
            if (parsed)
            {
                return parsed;
            }
        }
    }

    // 2. Scan all tables for a row containing Customer fields
    for (const rows of Object.values(tables))
    {
        if (Array.isArray(rows))
        {
            for (const row of rows)
            {
                const parsed = parseCustomerDetailsRow(row);
                if (parsed)
                {
                    return parsed;
                }
            }
        }
    }

    // 3. Fallback: lenient parsing on first table with rows
    for (const rows of Object.values(tables))
    {
        if (Array.isArray(rows) && rows.length > 0)
        {
            const parsed = parseCustomerDetailsRow(rows[0], true);
            if (parsed)
            {
                return parsed;
            }
        }
    }

    return null;
}

export function getCustomerApiError(error: unknown, fallback: string): Error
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

export const customerService = {
    /** Loads Customer details for editing */
    async getDetails(slId: number, signal?: AbortSignal): Promise<CustomerDetailsResult>
    {
        const response = await apiClient.get<ApiEnvelope<DetailsTables>>(
            "/api/Finance/Customer-Master/Details",
            {
                params: { QString1: slId },
                signal,
            },
        );

        const raw = response.data;
        const tables = raw?.tables ?? (Array.isArray(raw) ? { Table0: raw } : raw as unknown as Record<string, readonly unknown[]> | undefined);
        const details = extractCustomerDetailsFromTables(tables);

        return {
            details,
        };
    },

    /** Loads active customer types for dropdown (GET /api/Dropdown/Sales/CustomerType/Active) */
    async getActiveCustomerTypes(signal?: AbortSignal): Promise<readonly DropdownLookupRow[]>
    {
        const response = await apiClient.get<ApiEnvelope<Record<string, readonly DropdownLookupRow[] | undefined>>>(
            "/api/Dropdown/Sales/CustomerType/Active",
            { signal },
        );

        const tables = response.data.tables;
        if (tables)
        {
            const firstTable = Object.values(tables)[0];
            if (Array.isArray(firstTable))
            {
                return firstTable as readonly DropdownLookupRow[];
            }
        }
        return [];
    },

    /** Loads system states for dropdown (GET /api/Dropdown/System/State) */
    async getSystemStates(signal?: AbortSignal): Promise<readonly DropdownLookupRow[]>
    {
        const response = await apiClient.get<ApiEnvelope<Record<string, readonly DropdownLookupRow[] | undefined>>>(
            "/api/Dropdown/System/State",
            { signal },
        );

        const tables = response.data.tables;
        if (tables)
        {
            const firstTable = Object.values(tables)[0];
            if (Array.isArray(firstTable))
            {
                return firstTable as readonly DropdownLookupRow[];
            }
        }
        return [];
    },

    /** Saves or updates a Customer master record (22 required parameters) */
    async save(payload: CustomerSavePayload): Promise<OperationResult>
    {
        try
        {
            const response = await apiClient.post<ApiEnvelope<SaveTables>>(
                "/api/Finance/Customer-Master/Save",
                payload,
            );

            const row = response.data.tables?.Customer_Master?.[0]
                ?? (response.data.tables ? Object.values(response.data.tables).flatMap((r) => r ?? [])[0] : undefined);

            const value = row?.ReturnVal ?? response.data.outputParameters?.ResultVal;
            const message = row?.ReturnMessage ?? response.data.outputParameters?.ResultMessage;
            const type = row?.ReturnType ?? response.data.outputParameters?.ResultType;

            if (typeof value !== "number" || value < 1)
            {
                const validation = response.data.errors?.map((item) => item.message?.trim()).filter(Boolean).join(" ");
                throw new OperationResultError(
                    operationResult(
                        safeMessage(message || validation || response.data.message, "The customer could not be saved."),
                        type,
                        0,
                    ),
                );
            }

            return operationResult(
                safeMessage(message, "Customer saved successfully."),
                type,
                value,
            );
        }
        catch (error)
        {
            throw getCustomerApiError(error, "Could not save Customer.");
        }
    },
};
