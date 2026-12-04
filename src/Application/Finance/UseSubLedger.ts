import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from "@tanstack/react-query";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { useFinanceSessionScope } from "./FinanceSessionScope";
import type {
    FinanceGLDropdownRow,
    SubLedgerDetailsResult,
    SubLedgerSavePayload,
} from "@/Domain/Finance/SubLedgerModel";
import type { OperationResult } from "@/Infrastructure/Api/OperationResult";
import { subLedgerService } from "@/Infrastructure/Finance/SubLedgerService";

export const subLedgerQueryKeys = {
    all: (scope: number) => [ "finance", scope, "sl-master-others" ] as const,
    activeGL: (scope: number) => [ "finance", scope, "gl", "active" ] as const,
    details: (scope: number, slId: number) => [ "finance", scope, "sl-master-others", "details", slId ] as const,
};

/** Loads active General Ledgers for lookup/dropdown */
export function useSubLedgerActiveGL(): UseQueryResult<readonly FinanceGLDropdownRow[], Error>
{
    const scope = useFinanceSessionScope();
    return useQuery({
        queryKey: subLedgerQueryKeys.activeGL(scope),
        queryFn: ({ signal }) => subLedgerService.getActiveGL(signal),
        staleTime: 300_000,
    });
}

/** Loads SL master account details and any inactive GL references for edit mode */
export function useSubLedgerDetails(slId: number): UseQueryResult<SubLedgerDetailsResult, Error>
{
    const scope = useFinanceSessionScope();
    return useQuery({
        queryKey: subLedgerQueryKeys.details(scope, slId),
        queryFn: ({ signal }) => subLedgerService.getDetails(slId, signal),
        enabled: slId > 0,
        staleTime: 60_000,
        retry: false,
    });
}

/** Mutation hook to create or update a Sub Ledger account */
export function useSubLedgerSave(): UseMutationResult<OperationResult, Error, SubLedgerSavePayload, number>
{
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: SubLedgerSavePayload) => subLedgerService.save(payload),
        onMutate: () => authenticationTokenStorage.getSessionRevision(),
        onSuccess: async (_result, variables, sessionScope) =>
        {
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            if (variables.SL_ID > 0)
            {
                await queryClient.invalidateQueries({
                    queryKey: subLedgerQueryKeys.details(sessionScope, variables.SL_ID),
                });
            }
            await queryClient.invalidateQueries({
                queryKey: subLedgerQueryKeys.all(sessionScope),
            });
        },
    });
}
