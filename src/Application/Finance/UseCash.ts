import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from "@tanstack/react-query";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { useFinanceSessionScope } from "./FinanceSessionScope";
import type {
    CashDetailsResult,
    CashSavePayload,
} from "@/Domain/Finance/CashModel";
import type { OperationResult } from "@/Infrastructure/Api/OperationResult";
import { cashService } from "@/Infrastructure/Finance/CashService";

export const cashQueryKeys = {
    all: (scope: number) => [ "finance", scope, "cash-master" ] as const,
    details: (scope: number, slId: number) => [ "finance", scope, "cash-master", "details", slId ] as const,
};

/** Loads Cash master account details for edit mode */
export function useCashDetails(slId: number): UseQueryResult<CashDetailsResult, Error>
{
    const scope = useFinanceSessionScope();
    return useQuery({
        queryKey: cashQueryKeys.details(scope, slId),
        queryFn: ({ signal }) => cashService.getDetails(slId, signal),
        enabled: slId > 0,
        staleTime: 60_000,
        retry: false,
    });
}

/** Mutation hook to create or update a Cash account */
export function useCashSave(): UseMutationResult<OperationResult, Error, CashSavePayload, number>
{
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: CashSavePayload) => cashService.save(payload),
        onMutate: () => authenticationTokenStorage.getSessionRevision(),
        onSuccess: async (_result, variables, sessionScope) =>
        {
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            if (variables.SL_ID > 0)
            {
                await queryClient.invalidateQueries({
                    queryKey: cashQueryKeys.details(sessionScope, variables.SL_ID),
                });
            }
            await queryClient.invalidateQueries({
                queryKey: cashQueryKeys.all(sessionScope),
            });
        },
    });
}
