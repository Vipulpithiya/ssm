import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from "@tanstack/react-query";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { useInventorySessionScope } from "./InventorySessionScope";
import type {
    DropdownLookupRow,
    SubGroupDetailsResult,
    SubGroupSavePayload,
} from "@/Domain/Inventory/SubGroupModel";
import type { OperationResult } from "@/Infrastructure/Api/OperationResult";
import { subGroupService } from "@/Infrastructure/Inventory/SubGroupService";

export const subGroupQueryKeys = {
    all: (scope: number) => [ "inventory", scope, "subgroup-master" ] as const,
    details: (scope: number, subGroupCode: number) => [ "inventory", scope, "subgroup-master", "details", subGroupCode ] as const,
    activeGroups: (scope: number) => [ "inventory", scope, "subgroup-master", "active-groups" ] as const,
};

/** Loads active groups for dropdown selection */
export function useActiveGroups(): UseQueryResult<readonly DropdownLookupRow[], Error>
{
    const scope = useInventorySessionScope();
    return useQuery({
        queryKey: subGroupQueryKeys.activeGroups(scope),
        queryFn: ({ signal }) => subGroupService.getActiveGroups(signal),
        staleTime: 5 * 60_000,
        retry: false,
    });
}

/** Loads SubGroup details and inactive groups for edit mode */
export function useSubGroupDetails(subGroupCode: number): UseQueryResult<SubGroupDetailsResult, Error>
{
    const scope = useInventorySessionScope();
    return useQuery({
        queryKey: subGroupQueryKeys.details(scope, subGroupCode),
        queryFn: ({ signal }) => subGroupService.getDetails(subGroupCode, signal),
        enabled: subGroupCode > 0,
        staleTime: 60_000,
        retry: false,
    });
}

/** Mutation hook to create or update a SubGroup master record */
export function useSubGroupSave(): UseMutationResult<OperationResult, Error, SubGroupSavePayload, number>
{
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: SubGroupSavePayload) => subGroupService.save(payload),
        onMutate: () => authenticationTokenStorage.getSessionRevision(),
        onSuccess: async (_result, variables, sessionScope) =>
        {
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            if (variables.SubGroup_Code > 0)
            {
                await queryClient.invalidateQueries({
                    queryKey: subGroupQueryKeys.details(sessionScope, variables.SubGroup_Code),
                });
            }
            await queryClient.invalidateQueries({
                queryKey: subGroupQueryKeys.all(sessionScope),
            });
        },
    });
}
