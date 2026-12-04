import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from "@tanstack/react-query";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { useInventorySessionScope } from "./InventorySessionScope";
import type {
    ManufacturerDetailsResult,
    ManufacturerSavePayload,
} from "@/Domain/Inventory/ManufacturerModel";
import type { OperationResult } from "@/Infrastructure/Api/OperationResult";
import { manufacturerService } from "@/Infrastructure/Inventory/ManufacturerService";

export const manufacturerQueryKeys = {
    all: (scope: number) => [ "inventory", scope, "manufacturer-master" ] as const,
    details: (scope: number, manufacturerCode: number) => [ "inventory", scope, "manufacturer-master", "details", manufacturerCode ] as const,
};

/** Loads Manufacturer details for edit mode */
export function useManufacturerDetails(manufacturerCode: number): UseQueryResult<ManufacturerDetailsResult, Error>
{
    const scope = useInventorySessionScope();
    return useQuery({
        queryKey: manufacturerQueryKeys.details(scope, manufacturerCode),
        queryFn: ({ signal }) => manufacturerService.getDetails(manufacturerCode, signal),
        enabled: manufacturerCode > 0,
        staleTime: 60_000,
        retry: false,
    });
}

/** Mutation hook to create or update a Manufacturer */
export function useManufacturerSave(): UseMutationResult<OperationResult, Error, ManufacturerSavePayload, number>
{
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: ManufacturerSavePayload) => manufacturerService.save(payload),
        onMutate: () => authenticationTokenStorage.getSessionRevision(),
        onSuccess: async (_result, variables, sessionScope) =>
        {
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            if (variables.Manufacturer_Code > 0)
            {
                await queryClient.invalidateQueries({
                    queryKey: manufacturerQueryKeys.details(sessionScope, variables.Manufacturer_Code),
                });
            }
            await queryClient.invalidateQueries({
                queryKey: manufacturerQueryKeys.all(sessionScope),
            });
        },
    });
}
