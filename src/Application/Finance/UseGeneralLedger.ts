import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from "@tanstack/react-query";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { useFinanceSessionScope } from "./FinanceSessionScope";
import type {
    FinanceGroupDropdownRow,
    GeneralLedgerDetailsResult,
    GeneralLedgerSavePayload,
} from "@/Domain/Finance/GeneralLedgerModel";
import type { OperationResult } from "@/Infrastructure/Api/OperationResult";
import { generalLedgerService } from "@/Infrastructure/Finance/GeneralLedgerService";

export const generalLedgerQueryKeys = {
    all: (scope: number) => [ "finance", scope, "gl-master" ] as const,
    activeGroups: (scope: number) => [ "finance", scope, "group", "active" ] as const,
    details: (scope: number, glCode: number) => [ "finance", scope, "gl-master", "details", glCode ] as const,
};

/** Loads active finance groups for lookup/dropdown */
export function useFinanceActiveGroups(): UseQueryResult<readonly FinanceGroupDropdownRow[], Error>
{
    const scope = useFinanceSessionScope();
    return useQuery({
        queryKey: generalLedgerQueryKeys.activeGroups(scope),
        queryFn: ({ signal }) => generalLedgerService.getActiveGroups(signal),
        staleTime: 300_000,
    });
}

/** Loads GL master account details and any inactive group references for edit mode */
export function useGeneralLedgerDetails(glCode: number): UseQueryResult<GeneralLedgerDetailsResult, Error>
{
    const scope = useFinanceSessionScope();
    return useQuery({
        queryKey: generalLedgerQueryKeys.details(scope, glCode),
        queryFn: ({ signal }) => generalLedgerService.getDetails(glCode, signal),
        enabled: glCode > 0,
        staleTime: 60_000,
        retry: false,
    });
}

/** Mutation hook to create or update a General Ledger account */
export function useGeneralLedgerSave(): UseMutationResult<OperationResult, Error, GeneralLedgerSavePayload, number>
{
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: GeneralLedgerSavePayload) => generalLedgerService.save(payload),
        onMutate: () => authenticationTokenStorage.getSessionRevision(),
        onSuccess: async (_result, variables, sessionScope) =>
        {
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            if (variables.GL_Code > 0)
            {
                await queryClient.invalidateQueries({
                    queryKey: generalLedgerQueryKeys.details(sessionScope, variables.GL_Code),
                });
            }
            await queryClient.invalidateQueries({
                queryKey: generalLedgerQueryKeys.all(sessionScope),
            });
        },
    });
}
