import { apiClient } from "@/Infrastructure/Api/Index";
import type { OperationResult } from "@/Infrastructure/Api/OperationResult";
import { fileService } from "@/Infrastructure/File/FileService";
import { getProfileApiError, getProfileMutationResult } from "@/Infrastructure/Profile/ProfileService";
import { mapRoleMenuMatrixRow, toRoleCodesParameter, type RoleMenuMatrixRow } from "@/Domain/Security/RoleMenuMatrix";
import {
    USER_FIELD_LIMITS,
    type RoleOption,
    type UserDetails,
    type UserDetailsResult,
    type UserSavePayload,
} from "@/Domain/Security/UserModel";

export const USER_ENDPOINTS = {
    details: "/api/Administration/Security/Users/Details",
    save: "/api/Administration/Security/Users/Save",
    activeRoles: "/api/Dropdown/Security/Role/Active",
    roleMenuActionMatrix: "/api/Administration/Security/Roles/MenuActionMatrix",
} as const;

interface DetailsEnvelope
{
    readonly tables?: {
        readonly User_Master_Details?: readonly UserDetails[];
        readonly User_Branch_Role_Mapping?: readonly { readonly Role_Code?: number | string | null }[];
    };
}

interface RoleDropdownRow
{
    readonly Col1?: number | string | null;
    readonly Col2?: string | null;
    readonly Col3?: string | null;
}

interface MenuActionMatrixEnvelope
{
    readonly tables?: { readonly Roles_Menu_Action_Matrix?: readonly Record<string, unknown>[] };
}

interface RoleDropdownEnvelope
{
    readonly tables?: Record<string, readonly RoleDropdownRow[] | undefined>;
}

function toRoleCode(value: unknown): number | null
{
    const code = typeof value === "number" ? value : typeof value === "string" ? Number(value) : Number.NaN;
    return Number.isInteger(code) && code > 0 ? code : null;
}

export function mapRoleOption(row: RoleDropdownRow): RoleOption | null
{
    const roleCode = toRoleCode(row.Col1);
    if (roleCode === null) return null;
    const roleName = (typeof row.Col2 === "string" ? row.Col2.trim() : "") || String(roleCode);
    const roleDescription = typeof row.Col3 === "string" ? row.Col3.trim() : "";
    return { roleCode, roleName, roleDescription };
}

export const userService = {
    /** 710305 — `0` returns no user row (create mode); a positive Login_ID loads the user and current-branch roles. */
    async getUserDetails(loginId: number, signal?: AbortSignal): Promise<UserDetailsResult>
    {
        const response = await apiClient.get<DetailsEnvelope>(USER_ENDPOINTS.details, { params: { QString1: loginId }, signal });
        const tables = response.data.tables;
        const details = tables?.User_Master_Details?.[0] ?? null;
        if (loginId > 0 && (!details || details.Login_ID !== loginId))
        {
            throw new Error("The requested user was not returned for the selected branch.");
        }
        const mapping = tables?.User_Branch_Role_Mapping;
        const roleCodes = Array.isArray(mapping)
            ? [ ...new Set(mapping.map((row) => toRoleCode(row.Role_Code)).filter((code): code is number => code !== null)) ]
            : [];
        return { details, roleCodes };
    },

    /** 730101 — active roles of the current branch plus inactive roles still assigned to the user. `QString1` is the Login_ID (`0` in create mode). */
    async getActiveRoles(loginId: number, signal?: AbortSignal): Promise<readonly RoleOption[]>
    {
        const response = await apiClient.get<RoleDropdownEnvelope>(USER_ENDPOINTS.activeRoles, { params: { QString1: loginId }, signal });
        const tables = response.data.tables;
        const rows = tables?.Role_Master_Dropdown;
        if (!rows) throw new Error("The branch's active roles were not returned by UTCLSDMAPI.");
        return rows.map(mapRoleOption).filter((role): role is RoleOption => role !== null);
    },

    /** 710306 — menu/action matrix of the given roles; `Role_Codes` is comma-separated (`1,2`). */
    async getRoleMenuActionMatrix(roleCodes: readonly number[], signal?: AbortSignal): Promise<readonly RoleMenuMatrixRow[]>
    {
        const codes = toRoleCodesParameter(roleCodes);
        if (!codes) return [];
        const response = await apiClient.get<MenuActionMatrixEnvelope>(USER_ENDPOINTS.roleMenuActionMatrix, { params: { Role_Codes: codes }, signal });
        const rows = response.data.tables?.Roles_Menu_Action_Matrix;
        if (!Array.isArray(rows)) throw new Error("The menu access of the selected roles was not returned.");
        return rows.map(mapRoleMenuMatrixRow).filter((row): row is RoleMenuMatrixRow => row !== null);
    },

    /** Uploads the picture through the shared File API and returns the stored file GUID for Login_Profile_Pic. */
    async uploadProfilePicture(file: File, signal?: AbortSignal): Promise<string>
    {
        try
        {
            const uploaded = await fileService.uploadImage(file, signal);
            const id = uploaded.File_ID.trim();
            if (!id || id.length > USER_FIELD_LIMITS.profilePic) throw new Error("The uploaded picture reference was not returned.");
            return id;
        }
        catch (error)
        {
            throw getProfileApiError(error, "The profile picture could not be uploaded.");
        }
    },

    /** 710307 — HTTP 200 may still carry a failed stored-procedure result; ReturnVal decides success. */
    async saveUser(payload: UserSavePayload): Promise<OperationResult>
    {
        try
        {
            const response = await apiClient.post(USER_ENDPOINTS.save, payload);
            return getProfileMutationResult(response.data, "sp_Login_Master");
        }
        catch (error)
        {
            throw getProfileApiError(error, "Could not save the user.");
        }
    },
};
