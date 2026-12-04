import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from "@tanstack/react-query";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { useInventorySessionScope } from "./InventorySessionScope";
import type {
    BrandDetailsResult,
    BrandSavePayload,
} from "@/Domain/Inventory/BrandModel";
import type { OperationResult } from "@/Infrastructure/Api/OperationResult";
import { brandService } from "@/Infrastructure/Inventory/BrandService";

export const brandQueryKeys = {
    all: (scope: number) => [ "inventory", scope, "brand-master" ] as const,
    details: (scope: number, brandCode: number) => [ "inventory", scope, "brand-master", "details", brandCode ] as const,
};

/** Loads Brand details for edit mode */
export function useBrandDetails(brandCode: number): UseQueryResult<BrandDetailsResult, Error>
{
    const scope = useInventorySessionScope();
    return useQuery({
        queryKey: brandQueryKeys.details(scope, brandCode),
        queryFn: ({ signal }) => brandService.getDetails(brandCode, signal),
        enabled: brandCode > 0,
        staleTime: 60_000,
        retry: false,
    });
}

/** Mutation hook to create or update a Brand */
export function useBrandSave(): UseMutationResult<OperationResult, Error, BrandSavePayload, number>
{
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: BrandSavePayload) => brandService.save(payload),
        onMutate: () => authenticationTokenStorage.getSessionRevision(),
        onSuccess: async (_result, variables, sessionScope) =>
        {
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            if (variables.Brand_Code > 0)
            {
                await queryClient.invalidateQueries({
                    queryKey: brandQueryKeys.details(sessionScope, variables.Brand_Code),
                });
            }
            await queryClient.invalidateQueries({
                queryKey: brandQueryKeys.all(sessionScope),
            });
        },
    });
}
