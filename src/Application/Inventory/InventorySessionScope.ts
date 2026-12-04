import { useSyncExternalStore } from "react";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";

/** Revision changes with user, branch or tenant; renewing the same session keeps its cache. */
export function useInventorySessionScope(): number
{
    return useSyncExternalStore(
        authenticationTokenStorage.subscribe,
        authenticationTokenStorage.getSessionRevision,
        authenticationTokenStorage.getSessionRevision,
    );
}
