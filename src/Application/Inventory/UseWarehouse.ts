import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from "@tanstack/react-query";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { useInventorySessionScope } from "./InventorySessionScope";
import { binQueryKeys } from "./UseBin";
import type {
    WarehouseDetailsResult,
    WarehouseSavePayload,
} from "@/Domain/Inventory/WarehouseModel";
import type { OperationResult } from "@/Infrastructure/Api/OperationResult";
import { warehouseService } from "@/Infrastructure/Inventory/WarehouseService";

export const warehouseQueryKeys = {
    all: (scope: number) => [ "inventory", scope, "warehouse-master" ] as const,
    details: (scope: number, whCode: number) => [ "inventory", scope, "warehouse-master", "details", whCode ] as const,
};

/** Loads Warehouse details for edit mode */
export function useWarehouseDetails(whCode: number): UseQueryResult<WarehouseDetailsResult, Error>
{
    const scope = useInventorySessionScope();
    return useQuery({
        queryKey: warehouseQueryKeys.details(scope, whCode),
        queryFn: ({ signal }) => warehouseService.getDetails(whCode, signal),
        enabled: whCode > 0,
        staleTime: 60_000,
        retry: false,
    });
}

/** Mutation hook to create or update a Warehouse */
export function useWarehouseSave(): UseMutationResult<OperationResult, Error, WarehouseSavePayload, number>
{
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: WarehouseSavePayload) => warehouseService.save(payload),
        onMutate: () => authenticationTokenStorage.getSessionRevision(),
        onSuccess: async (_result, variables, sessionScope) =>
        {
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            if (variables.WH_Code > 0)
            {
                await queryClient.invalidateQueries({
                    queryKey: warehouseQueryKeys.details(sessionScope, variables.WH_Code),
                });
            }
            await queryClient.invalidateQueries({
                queryKey: warehouseQueryKeys.all(sessionScope),
            });
            await queryClient.invalidateQueries({
                queryKey: binQueryKeys.activeWarehouses(sessionScope),
            });
        },
    });
}
