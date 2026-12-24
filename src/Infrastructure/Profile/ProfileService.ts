import axios from "axios";
import { apiClient } from "@/Infrastructure/Api/Index";
import { OperationResultError, operationResult, type OperationResult } from "@/Infrastructure/Api/OperationResult";

interface ApiResultRow
{
    readonly ReturnVal?: number | null;
    readonly ReturnType?: string | null;
    readonly ReturnMessage?: string | null;
}

interface ApiEnvelope<TTables>
{
    readonly tables?: TTables;
    readonly success?: boolean;
    readonly message?: string | null;
    readonly errors?: readonly { readonly message?: string | null }[];
    readonly outputParameters?: {
        readonly ResultVal?: number | null;
        readonly ResultType?: string | null;
        readonly ResultMessage?: string | null;
    };
}

export interface ProfileDetails
{
    readonly Login_User_Name: string;
    readonly Login_Display_Name: string;
    readonly Login_Email: string;
    readonly Login_Mobile_No: string;
    readonly Login_Profile_Pic?: string | null;
    readonly Login_EMP_Code?: string | null;
    readonly File_Name?: string | null;
    readonly File_Extension?: string | null;
    readonly File_Content_Type?: string | null;
    readonly File_Size?: number | null;
    readonly File_Path?: string | null;
}

export interface ProfileUpdate
{
    readonly Login_User_Name: string;
    readonly Login_Display_Name: string;
    readonly Login_Email: string;
    readonly Login_Mobile_No: string;
    readonly File_ID: string;
    readonly File_Name: string;
    readonly File_Extension: string;
    readonly File_Content_Type: string;
    readonly File_Size: number;
    readonly File_Path: string;
}

export interface FavoriteMenu
{
    readonly Login_Favorite_Menu_Code: string;
    readonly Login_Favorite_Sort_Order: number;
    readonly Menu_Name?: string | null;
    readonly Menu_Parent_Path?: string | null;
    readonly Menu_Action_Route?: string | null;
}

export interface FavoriteMenuUpdateRow
{
    readonly Login_Favorite_Menu_Code: string;
    readonly Login_Favorite_Sort_Order: number;
}

export interface LoginActivityRow
{
    readonly Login_At: string;
    readonly Login_IP?: string | null;
    readonly Login_Device?: string | null;
    readonly Login_Location?: string | null;
    readonly Login_Accuracy?: number | null;
}

/** Only safe, customer-facing errors should be displayed; never surface raw SQL internals. */
function safeMessage(value: unknown, fallback: string): string
{
    const text = typeof value === "string" ? value.trim() : "";
    return text && !/\b(sql|procedure|constraint|database|stack trace|insert fails|nvarchar|exception)\b/iu.test(text)
        ? text : fallback;
}

export function getProfileApiError(error: unknown, fallback: string): Error
{
    if (error instanceof OperationResultError) return error;
    if (axios.isAxiosError(error))
    {
        const payload = error.response?.data as {
            readonly errors?: readonly { readonly message?: string | null }[];
            readonly message?: string | null;
            readonly tables?: Record<string, readonly ApiResultRow[] | undefined>;
            readonly outputParameters?: { readonly ResultMessage?: string | null };
        } | undefined;
        const validation = payload?.errors?.map((item) => item.message?.trim()).filter(Boolean).join(" ");
        const resultRow = payload?.tables && Object.values(payload.tables).flatMap((rows) => rows ?? [])[0];
        const message = safeMessage(resultRow?.ReturnMessage || payload?.outputParameters?.ResultMessage || validation || payload?.message, fallback);
        return new OperationResultError(operationResult(message, resultRow?.ReturnType, 0));
    }
    return error instanceof Error ? new Error(safeMessage(error.message, fallback)) : new Error(fallback);
}

/** An HTTP 200 can contain a failed stored-procedure result. Verify ReturnVal first. */
export function getProfileMutationResult(
    result: ApiEnvelope<Record<string, readonly ApiResultRow[] | undefined>>,
    resultSet: string,
): OperationResult
{
    const rows = result.tables?.[resultSet]
        ?? result.tables?.Login_Profile_Update
        ?? result.tables?.Profile_Update
        ?? (result.tables ? Object.values(result.tables).flatMap((r) => r ?? []) : []);
    const row = rows[0];
    const value = row?.ReturnVal ?? result.outputParameters?.ResultVal;
    const message = row?.ReturnMessage ?? result.outputParameters?.ResultMessage;
    const type = row?.ReturnType ?? result.outputParameters?.ResultType;
    if (typeof value !== "number" || value < 1)
    {
        const validation = result.errors?.map((item) => item.message?.trim()).filter(Boolean).join(" ");
        throw new OperationResultError(operationResult(
            safeMessage(message || validation || result.message, "The server did not confirm the update. Please try again."), type, 0));
    }
    return operationResult(message, type, value);
}

export const profileService = {
    async getDetails(signal?: AbortSignal): Promise<ProfileDetails>
    {
        const response = await apiClient.get<ApiEnvelope<{ readonly Profile_Details?: readonly ProfileDetails[] }>>(
            "/api/Profile/Details", { signal });
        const row = response.data.tables?.Profile_Details?.[0];
        if (!row?.Login_User_Name)
        {
            throw new Error("Profile information was not returned by UTCLSDMAPI.");
        }
        const pic = row.Login_Profile_Pic?.trim();
        const isPlaceholder = (val: string | null | undefined): boolean =>
            !val || val === "00000000-0000-0000-0000-000000000000" || val === "-" || val.toLowerCase() === "none";

        const cleanPic = isPlaceholder(pic) ? null : pic;
        const filePath = isPlaceholder(row.File_Path?.trim()) ? null : row.File_Path!.trim();

        return {
            Login_User_Name: row.Login_User_Name,
            Login_Display_Name: row.Login_Display_Name ?? "",
            Login_Email: row.Login_Email ?? "",
            Login_Mobile_No: row.Login_Mobile_No ?? "",
            Login_Profile_Pic: cleanPic,
            Login_EMP_Code: row.Login_EMP_Code ?? null,
            File_Name: isPlaceholder(row.File_Name?.trim()) ? null : row.File_Name!.trim(),
            File_Extension: isPlaceholder(row.File_Extension?.trim()) ? null : row.File_Extension!.trim(),
            File_Content_Type: isPlaceholder(row.File_Content_Type?.trim()) ? null : row.File_Content_Type!.trim(),
            File_Size: row.File_Size ?? null,
            File_Path: filePath,
        };
    },

    async updateDetails(values: ProfileUpdate): Promise<OperationResult>
    {
        try
        {
            // Normalize File_ID to a clean 36-char GUID (fallback to empty GUID if invalid)
            const guidMatch = values.File_ID?.trim().match(/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/u);
            const normalizedGuid = guidMatch ? guidMatch[0].toLowerCase() : "00000000-0000-0000-0000-000000000000";

            const payload = {
                Login_User_Name: values.Login_User_Name.slice(0, 20),
                Login_Display_Name: values.Login_Display_Name.slice(0, 60),
                Login_Email: values.Login_Email.slice(0, 254),
                Login_Mobile_No: values.Login_Mobile_No.slice(0, 16),
                File_ID: normalizedGuid,
                File_Name: (values.File_Name?.trim() || "-").slice(0, 254),
                File_Extension: (values.File_Extension?.trim() || "-").slice(0, 5),
                File_Content_Type: (values.File_Content_Type?.trim() || "-").slice(0, 100),
                File_Size: Math.round(Number(values.File_Size) || 0),
                File_Path: (values.File_Path?.trim() || "-").slice(0, 60),
            };

            const result = await apiClient.post<ApiEnvelope<{
                readonly Profile_Update?: readonly ApiResultRow[];
                readonly Login_Profile_Update?: readonly ApiResultRow[];
            }>>("/api/Profile/Update", payload);
            return getProfileMutationResult(result.data, "Login_Profile_Update");
        }
        catch (error)
        {
            throw getProfileApiError(error, "Profile could not be saved.");
        }
    },

    async getFavorites(signal?: AbortSignal): Promise<readonly FavoriteMenu[]>
    {
        const response = await apiClient.get<ApiEnvelope<{ readonly Favorite_Menus?: readonly FavoriteMenu[] }>>(
            "/api/Profile/Favorite-Menus", { signal });
        return (response.data.tables?.Favorite_Menus ?? []).toSorted(
            (a, b) => a.Login_Favorite_Sort_Order - b.Login_Favorite_Sort_Order);
    },

    async updateFavorites(items: readonly FavoriteMenuUpdateRow[]): Promise<OperationResult>
    {
        try
        {
            // API contract: { Favorite_Menus: [ { Menu_Code, Sort_Order } ] }
            const result = await apiClient.post<ApiEnvelope<{ readonly sp_Login_Favorite_Menus_Update?: readonly ApiResultRow[] }>>(
                "/api/Profile/Favorite-Menus/Update", {
                    Favorite_Menus: items.map((item) => ({
                        Menu_Code: item.Login_Favorite_Menu_Code,
                        Sort_Order: item.Login_Favorite_Sort_Order,
                    })),
                });
            return getProfileMutationResult(result.data, "sp_Login_Favorite_Menus_Update");
        }
        catch (error)
        {
            throw getProfileApiError(error, "Favorite menus could not be saved.");
        }
    },

    async getLoginActivity(signal?: AbortSignal): Promise<readonly LoginActivityRow[]>
    {
        const response = await apiClient.get<ApiEnvelope<{ readonly Login_Activity?: readonly LoginActivityRow[] }>>(
            "/api/Profile/Login-Activity", { signal });
        return response.data.tables?.Login_Activity ?? [];
    },
};
