import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from "@tanstack/react-query";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { useFinanceSessionScope } from "./FinanceSessionScope";
import type {
    BankDetailsResult,
    BankSavePayload,
} from "@/Domain/Finance/BankModel";
import type { OperationResult } from "@/Infrastructure/Api/OperationResult";
import { bankService } from "@/Infrastructure/Finance/BankService";

export const bankQueryKeys = {
    all: (scope: number) => [ "finance", scope, "bank-master" ] as const,
    details: (scope: number, slId: number) => [ "finance", scope, "bank-master", "details", slId ] as const,
};

/** Loads Bank master account details for edit mode */
export function useBankDetails(slId: number): UseQueryResult<BankDetailsResult, Error>
{
    const scope = useFinanceSessionScope();
    return useQuery({
        queryKey: bankQueryKeys.details(scope, slId),
        queryFn: ({ signal }) => bankService.getDetails(slId, signal),
        enabled: slId > 0,
        staleTime: 60_000,
        retry: false,
    });
}

/** Mutation hook to create or update a Bank account */
export function useBankSave(): UseMutationResult<OperationResult, Error, BankSavePayload, number>
{
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: BankSavePayload) => bankService.save(payload),
        onMutate: () => authenticationTokenStorage.getSessionRevision(),
        onSuccess: async (_result, variables, sessionScope) =>
        {
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            if (variables.SL_ID > 0)
            {
                await queryClient.invalidateQueries({
                    queryKey: bankQueryKeys.details(sessionScope, variables.SL_ID),
                });
            }
            await queryClient.invalidateQueries({
                queryKey: bankQueryKeys.all(sessionScope),
            });
        },
    });
}
