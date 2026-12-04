import { useMutation, useQueryClient, type UseMutationResult } from "@tanstack/react-query";
import { MenuQueryKey } from "@/Application/Navigation/NavigationQueryKeys";
import type { AuthenticationSession } from "@/Domain/Authentication/Index";
import { authenticationService } from "@/Infrastructure/Authentication/Index";
import { getSessionQueryKey } from "./AuthenticationQueryKeys";

/** Switches the active session branch, then reloads session and menu authorization. */
export function useSwitchBranch(): UseMutationResult<AuthenticationSession, Error, number>
{
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (branchCode): Promise<AuthenticationSession> => authenticationService.switchBranchAsync(branchCode),
        mutationKey: [ "authentication", "switch-branch" ],
        onSuccess: async (session): Promise<void> =>
        {
            queryClient.setQueryData(getSessionQueryKey(), session);
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: MenuQueryKey }),
                queryClient.invalidateQueries({ queryKey: [ "home" ] }),
            ]);
        },
    });
}
