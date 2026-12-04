import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from "@tanstack/react-query";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import type { OperationResult } from "@/Infrastructure/Api/OperationResult";
import { userService } from "@/Infrastructure/Security/UserService";
import type { RoleOption, UserDetailsResult, UserSavePayload } from "@/Domain/Security/UserModel";
import { buildRoleMenuTree, toRoleCodesParameter, type RoleMenuNode } from "@/Domain/Security/RoleMenuMatrix";
import { useSecuritySessionScope } from "./SecuritySessionScope";

export const userQueryKeys = {
    all: (scope: number) => [ "security", scope, "users" ] as const,
    details: (scope: number, loginId: number) => [ "security", scope, "users", "details", loginId ] as const,
    activeRoles: (scope: number, loginId: number) => [ "security", scope, "roles", "active", loginId ] as const,
    roleMenuMatrix: (scope: number, roleCodes: string) => [ "security", scope, "roles", "menu-action-matrix", roleCodes ] as const,
};

/** 710305 — only called for an existing user; create mode needs no details request. */
export function useUserDetails(loginId: number): UseQueryResult<UserDetailsResult, Error>
{
    const scope = useSecuritySessionScope();
    return useQuery({
        queryKey: userQueryKeys.details(scope, loginId),
        queryFn: ({ signal }) => userService.getUserDetails(loginId, signal),
        enabled: loginId > 0,
        staleTime: 60_000,
        retry: false,
    });
}

/** 730101 — branch-scoped; the session scope in the key refetches after a branch switch. */
export function useActiveRoles(loginId: number): UseQueryResult<readonly RoleOption[], Error>
{
    const scope = useSecuritySessionScope();
    return useQuery({
        queryKey: userQueryKeys.activeRoles(scope, loginId),
        queryFn: ({ signal }) => userService.getActiveRoles(loginId, signal),
        staleTime: 60_000,
        retry: false,
    });
}

/** 710306 — refetches whenever the selected roles change. */
export function useRoleMenuTree(roleCodes: readonly number[]): UseQueryResult<readonly RoleMenuNode[], Error>
{
    const scope = useSecuritySessionScope();
    const codes = toRoleCodesParameter(roleCodes);
    return useQuery({
        queryKey: userQueryKeys.roleMenuMatrix(scope, codes),
        queryFn: async ({ signal }) => buildRoleMenuTree(await userService.getRoleMenuActionMatrix(roleCodes, signal)),
        enabled: codes.length > 0,
        staleTime: 60_000,
        retry: false,
    });
}

export interface UserSaveRequest
{
    readonly payload: UserSavePayload;
    /** A newly chosen picture; uploaded first and its file GUID sent as Login_Profile_Pic. */
    readonly photo: File | null;
}

async function saveWithPhoto({ payload, photo }: UserSaveRequest): Promise<OperationResult>
{
    if (!photo) return userService.saveUser(payload);
    const sessionRevision = authenticationTokenStorage.getSessionRevision();
    const pictureId = await userService.uploadProfilePicture(photo);
    if (sessionRevision !== authenticationTokenStorage.getSessionRevision()) throw new Error("The session changed. Please reopen the user.");
    return userService.saveUser({ ...payload, Login_Profile_Pic: pictureId });
}

/** 710307 — create or update; the session revision guards cache invalidation after a branch/user switch. */
export function useUserSave(): UseMutationResult<OperationResult, Error, UserSaveRequest, number>
{
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: saveWithPhoto,
        onMutate: () => authenticationTokenStorage.getSessionRevision(),
        onSuccess: async (_result, variables, sessionScope) =>
        {
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            if (variables.payload.Login_ID > 0)
            {
                await queryClient.invalidateQueries({ queryKey: userQueryKeys.details(sessionScope, variables.payload.Login_ID) });
            }
            await queryClient.invalidateQueries({ queryKey: userQueryKeys.all(sessionScope) });
        },
    });
}
