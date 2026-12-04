import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from "@tanstack/react-query";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { useInventorySessionScope } from "./InventorySessionScope";
import type {
    BinDetailsResult,
    BinSavePayload,
    DropdownLookupRow,
} from "@/Domain/Inventory/BinModel";
import type { OperationResult } from "@/Infrastructure/Api/OperationResult";
import { binService } from "@/Infrastructure/Inventory/BinService";

export const binQueryKeys = {
    all: (scope: number) => [ "inventory", scope, "bin-master" ] as const,
    details: (scope: number, binCode: number) => [ "inventory", scope, "bin-master", "details", binCode ] as const,
    activeWarehouses: (scope: number) => [ "inventory", scope, "bin-master", "active-warehouses" ] as const,
};

/** Loads active warehouses for dropdown selection */
export function useActiveWarehouses(): UseQueryResult<readonly DropdownLookupRow[], Error>
{
    const scope = useInventorySessionScope();
    return useQuery({
        queryKey: binQueryKeys.activeWarehouses(scope),
        queryFn: ({ signal }) => binService.getActiveWarehouses(signal),
        staleTime: 5 * 60_000,
        retry: false,
    });
}

/** Loads BIN details and inactive warehouses for edit mode */
export function useBinDetails(binCode: number): UseQueryResult<BinDetailsResult, Error>
{
    const scope = useInventorySessionScope();
    return useQuery({
        queryKey: binQueryKeys.details(scope, binCode),
        queryFn: ({ signal }) => binService.getDetails(binCode, signal),
        enabled: binCode > 0,
        staleTime: 60_000,
        retry: false,
    });
}

/** Mutation hook to create or update a BIN master record */
export function useBinSave(): UseMutationResult<OperationResult, Error, BinSavePayload, number>
{
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: BinSavePayload) => binService.save(payload),
        onMutate: () => authenticationTokenStorage.getSessionRevision(),
        onSuccess: async (_result, variables, sessionScope) =>
        {
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            if (variables.BIN_Code > 0)
            {
                await queryClient.invalidateQueries({
                    queryKey: binQueryKeys.details(sessionScope, variables.BIN_Code),
                });
            }
            await queryClient.invalidateQueries({
                queryKey: binQueryKeys.all(sessionScope),
            });
        },
    });
}
