import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from "@tanstack/react-query";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { useFinanceSessionScope } from "./FinanceSessionScope";
import type {
    PaymentModeDetailsResult,
    PaymentModeSavePayload,
} from "@/Domain/Finance/PaymentModesModel";
import type { OperationResult } from "@/Infrastructure/Api/OperationResult";
import { paymentModesService } from "@/Infrastructure/Finance/PaymentModesService";

export const paymentModeQueryKeys = {
    all: (scope: number) => [ "finance", scope, "payment-modes" ] as const,
    details: (scope: number, paymentModeCode: number) => [ "finance", scope, "payment-modes", "details", paymentModeCode ] as const,
};

/** Loads Payment Mode details for edit mode */
export function usePaymentModeDetails(paymentModeCode: number): UseQueryResult<PaymentModeDetailsResult, Error>
{
    const scope = useFinanceSessionScope();
    return useQuery({
        queryKey: paymentModeQueryKeys.details(scope, paymentModeCode),
        queryFn: ({ signal }) => paymentModesService.getDetails(paymentModeCode, signal),
        enabled: paymentModeCode > 0,
        staleTime: 60_000,
        retry: false,
    });
}

/** Mutation hook to create or update a Payment Mode */
export function usePaymentModeSave(): UseMutationResult<OperationResult, Error, PaymentModeSavePayload, number>
{
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: PaymentModeSavePayload) => paymentModesService.save(payload),
        onMutate: () => authenticationTokenStorage.getSessionRevision(),
        onSuccess: async (_result, variables, sessionScope) =>
        {
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            if (variables.Payment_Mode_Code > 0)
            {
                await queryClient.invalidateQueries({
                    queryKey: paymentModeQueryKeys.details(sessionScope, variables.Payment_Mode_Code),
                });
            }
            await queryClient.invalidateQueries({
                queryKey: paymentModeQueryKeys.all(sessionScope),
            });
        },
    });
}
