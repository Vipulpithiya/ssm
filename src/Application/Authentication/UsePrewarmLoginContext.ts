import { useCallback } from "react";

/** Starts the non-sensitive public-IP lookup after the user begins interacting with Login. */
export function usePrewarmLoginContext(): () => void
{
    return useCallback((): void =>
    {
        void import("@/Infrastructure/Authentication/BrowserLoginContext")
            .then(({ prewarmBrowserLoginContext }) => prewarmBrowserLoginContext())
            .catch(() => undefined);
    }, []);
}
