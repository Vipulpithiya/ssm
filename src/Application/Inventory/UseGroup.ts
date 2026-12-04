import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from "@tanstack/react-query";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { useInventorySessionScope } from "./InventorySessionScope";
import { subGroupQueryKeys } from "./UseSubGroup";
import type {
    DropdownLookupRow,
    GroupDetailsResult,
    GroupSavePayload,
} from "@/Domain/Inventory/GroupModel";
import type { OperationResult } from "@/Infrastructure/Api/OperationResult";
import { groupService } from "@/Infrastructure/Inventory/GroupService";

export const groupQueryKeys = {
    all: (scope: number) => [ "inventory", scope, "group-master" ] as const,
    details: (scope: number, groupCode: number) => [ "inventory", scope, "group-master", "details", groupCode ] as const,
    activeCategories: (scope: number) => [ "inventory", scope, "group-master", "active-categories" ] as const,
};

/** Loads active categories for dropdown selection */
export function useActiveCategories(): UseQueryResult<readonly DropdownLookupRow[], Error>
{
    const scope = useInventorySessionScope();
    return useQuery({
        queryKey: groupQueryKeys.activeCategories(scope),
        queryFn: ({ signal }) => groupService.getActiveCategories(signal),
        staleTime: 5 * 60_000,
        retry: false,
    });
}

/** Loads Group details and inactive categories for edit mode */
export function useGroupDetails(groupCode: number): UseQueryResult<GroupDetailsResult, Error>
{
    const scope = useInventorySessionScope();
    return useQuery({
        queryKey: groupQueryKeys.details(scope, groupCode),
        queryFn: ({ signal }) => groupService.getDetails(groupCode, signal),
        enabled: groupCode > 0,
        staleTime: 60_000,
        retry: false,
    });
}

/** Mutation hook to create or update a Group master record */
export function useGroupSave(): UseMutationResult<OperationResult, Error, GroupSavePayload, number>
{
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: GroupSavePayload) => groupService.save(payload),
        onMutate: () => authenticationTokenStorage.getSessionRevision(),
        onSuccess: async (_result, variables, sessionScope) =>
        {
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            if (variables.Group_Code > 0)
            {
                await queryClient.invalidateQueries({
                    queryKey: groupQueryKeys.details(sessionScope, variables.Group_Code),
                });
            }
            await queryClient.invalidateQueries({
                queryKey: groupQueryKeys.all(sessionScope),
            });
            await queryClient.invalidateQueries({
                queryKey: subGroupQueryKeys.activeGroups(sessionScope),
            });
        },
    });
}
