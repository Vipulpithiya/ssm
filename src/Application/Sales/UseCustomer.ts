import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from "@tanstack/react-query";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { useSalesSessionScope } from "./SalesSessionScope";
import type {
    CustomerDetailsResult,
    CustomerSavePayload,
    DropdownLookupRow,
} from "@/Domain/Sales/CustomerModel";
import type { OperationResult } from "@/Infrastructure/Api/OperationResult";
import { customerService } from "@/Infrastructure/Sales/CustomerService";

export const customerQueryKeys = {
    all: (scope: number) => [ "sales", scope, "customer-master" ] as const,
    activeCustomerTypes: (scope: number) => [ "sales", scope, "customer-type", "active" ] as const,
    states: (scope: number) => [ "sales", scope, "system", "states" ] as const,
    details: (scope: number, slId: number) => [ "sales", scope, "customer-master", "details", slId ] as const,
};

/** Loads active customer types for dropdown */
export function useActiveCustomerTypes(): UseQueryResult<readonly DropdownLookupRow[], Error>
{
    const scope = useSalesSessionScope();
    return useQuery({
        queryKey: customerQueryKeys.activeCustomerTypes(scope),
        queryFn: ({ signal }) => customerService.getActiveCustomerTypes(signal),
        staleTime: 300_000,
    });
}

/** Loads system states for dropdown */
export function useSystemStates(): UseQueryResult<readonly DropdownLookupRow[], Error>
{
    const scope = useSalesSessionScope();
    return useQuery({
        queryKey: customerQueryKeys.states(scope),
        queryFn: ({ signal }) => customerService.getSystemStates(signal),
        staleTime: 300_000,
    });
}

/** Loads Customer master details for edit mode */
export function useCustomerDetails(slId: number): UseQueryResult<CustomerDetailsResult, Error>
{
    const scope = useSalesSessionScope();
    return useQuery({
        queryKey: customerQueryKeys.details(scope, slId),
        queryFn: ({ signal }) => customerService.getDetails(slId, signal),
        enabled: slId > 0,
        staleTime: 60_000,
        retry: false,
    });
}

/** Mutation hook to create or update a Customer */
export function useCustomerSave(): UseMutationResult<OperationResult, Error, CustomerSavePayload, number>
{
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: CustomerSavePayload) => customerService.save(payload),
        onMutate: () => authenticationTokenStorage.getSessionRevision(),
        onSuccess: async (_result, variables, sessionScope) =>
        {
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            if (variables.SL_ID > 0)
            {
                await queryClient.invalidateQueries({
                    queryKey: customerQueryKeys.details(sessionScope, variables.SL_ID),
                });
            }
            await queryClient.invalidateQueries({
                queryKey: customerQueryKeys.all(sessionScope),
            });
        },
    });
}
