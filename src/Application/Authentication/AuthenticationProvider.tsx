import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore, type ReactNode } from "react";
import type { AuthenticationSession } from "@/Domain/Authentication/Index";
import type { ApiLoadingMode } from "@/Infrastructure/Api/Index";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { loadAuthenticationService } from "@/Infrastructure/Authentication/LoadAuthenticationService";
import { AuthenticationContext, type AuthenticationContextValue, type AuthenticationStatus } from "./AuthenticationContext";
import { getSessionQueryKey, SessionQueryPrefix } from "./AuthenticationQueryKeys";

export interface AuthenticationProviderProps
{
    readonly children: ReactNode;
    readonly sessionLoadingMode?: ApiLoadingMode;
}

function normalizeError(value: unknown): Error
{
    return value instanceof Error ? value : new Error("The authenticated session could not be loaded.");
}

/** Restores and exposes the current UTCLSDMAPI authentication session. */
export function AuthenticationProvider({ children, sessionLoadingMode }: AuthenticationProviderProps): React.JSX.Element
{
    const queryClient = useQueryClient();
    useSyncExternalStore(authenticationTokenStorage.subscribe, authenticationTokenStorage.getRevision, authenticationTokenStorage.getRevision);
    const hasToken = authenticationTokenStorage.getToken() !== null;
    const sessionRevision = authenticationTokenStorage.getSessionRevision();
    const previousSession = useRef(sessionRevision);
    const firstLoginRequired = authenticationTokenStorage.getFirstLoginRequired();
    const fetchSession = useCallback(async ({ signal }: { readonly signal: AbortSignal }): Promise<AuthenticationSession> =>
        (await loadAuthenticationService()).getSessionAsync(signal, sessionLoadingMode), [ sessionLoadingMode ]);
    const sessionQuery = useQuery({
        enabled: hasToken && !firstLoginRequired,
        queryFn: fetchSession,
        queryKey: getSessionQueryKey(),
        refetchOnWindowFocus: false,
        retry: false,
        staleTime: 60_000,
    });

    useEffect(() =>
    {
        if (hasToken && previousSession.current === sessionRevision)
        {
            return;
        }

        previousSession.current = sessionRevision;
        queryClient.removeQueries({ queryKey: SessionQueryPrefix,
            predicate: query => !hasToken || query.queryKey[2] !== sessionRevision });
        queryClient.removeQueries({ queryKey: [ "navigation", "menus" ] });
        queryClient.removeQueries({ queryKey: [ "home" ] });
        queryClient.removeQueries({ queryKey: [ "account" ] });
        queryClient.removeQueries({ queryKey: [ "data-grid" ] });
        queryClient.removeQueries({ queryKey: [ "role-permissions" ] });
        queryClient.removeQueries({ queryKey: [ "finance" ],
            predicate: query => !hasToken || query.queryKey[1] !== sessionRevision });
    }, [ hasToken, sessionRevision, queryClient ]);

    const logout = useCallback((): void =>
    {
        authenticationTokenStorage.clear();
        queryClient.removeQueries({ queryKey: SessionQueryPrefix });
        queryClient.removeQueries({ queryKey: [ "navigation", "menus" ] });
        queryClient.removeQueries({ queryKey: [ "home" ] });
        queryClient.removeQueries({ queryKey: [ "account" ] });
        queryClient.removeQueries({ queryKey: [ "data-grid" ] });
        queryClient.removeQueries({ queryKey: [ "role-permissions" ] });
        queryClient.removeQueries({ queryKey: [ "finance" ] });
    }, [ queryClient ]);

    const initializeAsync = useCallback(async (): Promise<AuthenticationSession | null> =>
    {
        if (authenticationTokenStorage.getToken() === null)
        {
            return null;
        }

        return queryClient.fetchQuery({
            queryFn: fetchSession,
            queryKey: getSessionQueryKey(),
            staleTime: 60_000,
        });
    }, [ queryClient, fetchSession ]);

    const reloadAsync = useCallback(async (): Promise<AuthenticationSession | null> =>
    {
        if (authenticationTokenStorage.getToken() === null)
        {
            return null;
        }

        const result = await sessionQuery.refetch();
        if (result.error !== null)
        {
            throw result.error;
        }

        return result.data ?? null;
    }, [ sessionQuery ]);

    let status: AuthenticationStatus;
    if (!hasToken)
    {
        status = "anonymous";
    }
    else if (sessionQuery.isError)
    {
        status = "error";
    }
    else if (sessionQuery.data === undefined)
    {
        status = "loading";
    }
    else
    {
        status = "authenticated";
    }

    const value = useMemo<AuthenticationContextValue>(() => ({
        error: sessionQuery.error === null ? null : normalizeError(sessionQuery.error),
        initializeAsync,
        logout,
        reloadAsync,
        session: sessionQuery.data ?? null,
        status,
        passwordChangeRequired: firstLoginRequired || (sessionQuery.data?.passwordChangedAt === null && hasToken),
    }), [ initializeAsync, logout, reloadAsync, sessionQuery.data, sessionQuery.error, status, firstLoginRequired, hasToken ]);

    return <AuthenticationContext value={value}>{children}</AuthenticationContext>;
}
