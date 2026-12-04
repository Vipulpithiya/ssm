import { useSyncExternalStore } from "react";

const ReducedMotionQuery = "(prefers-reduced-motion: reduce)";

function getReducedMotionQuery(): MediaQueryList | null
{
    return typeof window === "undefined" || typeof window.matchMedia !== "function" ? null : window.matchMedia(ReducedMotionQuery);
}

function subscribeReducedMotion(onStoreChange: () => void): () => void
{
    const mediaQuery = getReducedMotionQuery();
    if (mediaQuery === null)
    {
        return (): void => undefined;
    }
    mediaQuery.addEventListener("change", onStoreChange);

    return (): void =>
    {
        mediaQuery.removeEventListener("change", onStoreChange);
    };
}
/** Returns whether the operating environment requests reduced motion. */
export function useReducedMotion(): boolean
{
    return useSyncExternalStore(
        subscribeReducedMotion,
        (): boolean => getReducedMotionQuery()?.matches === true,
        (): boolean => false,
    );
}
