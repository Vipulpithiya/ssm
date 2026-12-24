import { apiClient } from "@/Infrastructure/Api/Index";
import type { RolePermissionRow } from "@/Domain/Roles/RolePermissions";
import type { OperationResult } from "@/Infrastructure/Api/OperationResult";
import { getProfileApiError, getProfileMutationResult } from "@/Infrastructure/Profile/ProfileService";

export interface RoleDetails
{
    readonly Role_Code: number;
    readonly Role_Name: string;
    readonly Role_Description: string | null;
    readonly Role_Branch_Code: number;
    readonly Role_Is_Active: boolean;
}

export interface RolePermissionSave
{
    readonly Role_Code: number;
    readonly Role_Name: string;
    readonly Role_Description: string;
    readonly Role_Is_Active: boolean;
    readonly Role_Menu_Action_Mapping: readonly RolePermissionRow[];
}

interface RoleDetailsEnvelope
{
    readonly tables?: {
        readonly Role_Details?: readonly RoleDetails[];
        readonly Role_Menu_Action_Mapping?: readonly RolePermissionRow[];
    };
}

interface RoleListEnvelope
{
    readonly tables?: {
        readonly Role_Master?: readonly Pick<RoleDetails, "Role_Code" | "Role_Name" | "Role_Description">[];
    };
}

/** Reads a role only from the authenticated user's branch. Never creates dummy role data. */
export const roleService = {
    async details(code: number, branch: number, signal?: AbortSignal): Promise<{ readonly role: RoleDetails; readonly permissions: readonly RolePermissionRow[] }>
    {
        const response = await apiClient.get<RoleDetailsEnvelope>("/api/Administration/Security/Role/Details", {
            params: { QString1: code }, signal,
        });
        const row = response.data.tables?.Role_Details?.[0];
        if (!row || row.Role_Code !== code || row.Role_Branch_Code !== branch)
        {
            throw new Error("The requested role was not returned for the selected branch.");
        }
        const mapping = response.data.tables?.Role_Menu_Action_Mapping;
        if (!Array.isArray(mapping)) throw new Error("The role's permission mappings were not returned by UTCLSDMAPI.");
        return { role: row, permissions: mapping };
    },

    /** Existing Users/Details API provides a branch-scoped list of active roles. */
    async activeRoles(signal?: AbortSignal): Promise<readonly Pick<RoleDetails, "Role_Code" | "Role_Name" | "Role_Description">[]>
    {
        const response = await apiClient.get<RoleListEnvelope>("/api/Administration/Security/Users/Details", {
            params: { QString1: 0 }, signal,
        });
        if (!Array.isArray(response.data.tables?.Role_Master))
        {
            throw new Error("The branch's role list was not returned by UTCLSDMAPI.");
        }
        return response.data.tables.Role_Master;
    },

    /** Role Master and its full TVP are updated in one existing stored-procedure transaction. */
    async savePermissions(payload: RolePermissionSave): Promise<OperationResult>
    {
        try
        {
            // Save uses tt_Menu_Action_Codes column names; Role/Details keeps the prefixed names.
            const response = await apiClient.post("/api/Administration/Security/Role/Save", {
                ...payload,
                Role_Menu_Action_Mapping: payload.Role_Menu_Action_Mapping.map((row) => ({
                    Menu_Code: row.Role_Menu_Action_Menu_Code,
                    Action_Code: row.Role_Menu_Action_Action_Code,
                })),
            });
            return getProfileMutationResult(response.data, "sp_Role_Master");
        }
        catch (error)
        {
            throw getProfileApiError(error, "Could not update role permissions.");
        }
    },

};
