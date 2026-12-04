import { useMutation, useQueryClient, type UseMutationResult } from "@tanstack/react-query";
import type { LoginCredentials, LoginResult } from "@/Domain/Authentication/Index";
import { loadAuthenticationService } from "@/Infrastructure/Authentication/LoadAuthenticationService";

/** Executes UTCLSDMAPI Login and refreshes authentication session state after success. */
export function useLogin(): UseMutationResult<LoginResult, Error, LoginCredentials>
{
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (credentials): Promise<LoginResult> => (await loadAuthenticationService()).loginAsync(credentials),
        mutationKey: [ "authentication", "login" ],
        onSuccess: (): void =>
        {
            queryClient.removeQueries({ queryKey: [ "navigation", "menus" ] });
            queryClient.removeQueries({ queryKey: [ "home" ] });
            queryClient.removeQueries({ queryKey: [ "account" ] });
        },
    });
}
