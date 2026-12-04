import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from "@tanstack/react-query";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { usePurchaseSessionScope } from "./PurchaseSessionScope";
import type {
    DropdownLookupRow,
    SupplierDetailsResult,
    SupplierSavePayload,
} from "@/Domain/Purchase/SupplierModel";
import type { OperationResult } from "@/Infrastructure/Api/OperationResult";
import { supplierService } from "@/Infrastructure/Purchase/SupplierService";

export const supplierQueryKeys = {
    all: (scope: number) => [ "purchase", scope, "supplier-master" ] as const,
    activeSupplierTypes: (scope: number) => [ "purchase", scope, "supplier-type", "active" ] as const,
    states: (scope: number) => [ "purchase", scope, "system", "states" ] as const,
    details: (scope: number, slId: number) => [ "purchase", scope, "supplier-master", "details", slId ] as const,
};

/** Loads active supplier types for dropdown */
export function useActiveSupplierTypes(): UseQueryResult<readonly DropdownLookupRow[], Error>
{
    const scope = usePurchaseSessionScope();
    return useQuery({
        queryKey: supplierQueryKeys.activeSupplierTypes(scope),
        queryFn: ({ signal }) => supplierService.getActiveSupplierTypes(signal),
        staleTime: 300_000,
    });
}

/** Loads system states for dropdown */
export function useSystemStates(): UseQueryResult<readonly DropdownLookupRow[], Error>
{
    const scope = usePurchaseSessionScope();
    return useQuery({
        queryKey: supplierQueryKeys.states(scope),
        queryFn: ({ signal }) => supplierService.getSystemStates(signal),
        staleTime: 300_000,
    });
}

/** Loads Supplier master details for edit mode */
export function useSupplierDetails(slId: number): UseQueryResult<SupplierDetailsResult, Error>
{
    const scope = usePurchaseSessionScope();
    return useQuery({
        queryKey: supplierQueryKeys.details(scope, slId),
        queryFn: ({ signal }) => supplierService.getDetails(slId, signal),
        enabled: slId > 0,
        staleTime: 60_000,
        retry: false,
    });
}

/** Mutation hook to create or update a Supplier */
export function useSupplierSave(): UseMutationResult<OperationResult, Error, SupplierSavePayload, number>
{
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: SupplierSavePayload) => supplierService.save(payload),
        onMutate: () => authenticationTokenStorage.getSessionRevision(),
        onSuccess: async (_result, variables, sessionScope) =>
        {
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            if (variables.SL_ID > 0)
            {
                await queryClient.invalidateQueries({
                    queryKey: supplierQueryKeys.details(sessionScope, variables.SL_ID),
                });
            }
            await queryClient.invalidateQueries({
                queryKey: supplierQueryKeys.all(sessionScope),
            });
        },
    });
}
