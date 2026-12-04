import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from "@tanstack/react-query";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { useInventorySessionScope } from "./InventorySessionScope";
import type {
    UomDetailsResult,
    UomSavePayload,
} from "@/Domain/Inventory/UomModel";
import type { OperationResult } from "@/Infrastructure/Api/OperationResult";
import { uomService } from "@/Infrastructure/Inventory/UomService";

export const uomQueryKeys = {
    all: (scope: number) => [ "inventory", scope, "uom-master" ] as const,
    details: (scope: number, uomCode: number) => [ "inventory", scope, "uom-master", "details", uomCode ] as const,
};

/** Loads UOM details for edit mode */
export function useUomDetails(uomCode: number): UseQueryResult<UomDetailsResult, Error>
{
    const scope = useInventorySessionScope();
    return useQuery({
        queryKey: uomQueryKeys.details(scope, uomCode),
        queryFn: ({ signal }) => uomService.getDetails(uomCode, signal),
        enabled: uomCode > 0,
        staleTime: 60_000,
        retry: false,
    });
}

/** Mutation hook to create or update a UOM */
export function useUomSave(): UseMutationResult<OperationResult, Error, UomSavePayload, number>
{
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: UomSavePayload) => uomService.save(payload),
        onMutate: () => authenticationTokenStorage.getSessionRevision(),
        onSuccess: async (_result, variables, sessionScope) =>
        {
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            if (variables.UOM_Code > 0)
            {
                await queryClient.invalidateQueries({
                    queryKey: uomQueryKeys.details(sessionScope, variables.UOM_Code),
                });
            }
            await queryClient.invalidateQueries({
                queryKey: uomQueryKeys.all(sessionScope),
            });
        },
    });
}
