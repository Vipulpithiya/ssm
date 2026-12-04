import { useSyncExternalStore } from "react";
import { ThemeModes, type ResolvedThemeMode } from "./ThemeMode.ts";

const DarkThemeQuery = "(prefers-color-scheme: dark)";

function getMediaQuery(): MediaQueryList | null
{
    return typeof window === "undefined" || typeof window.matchMedia !== "function" ? null : window.matchMedia(DarkThemeQuery);
}

function subscribe(onStoreChange: () => void): () => void
{
    const mediaQuery = getMediaQuery();
    if (mediaQuery === null)
    {
        return (): void =>
        {
            return;
        };
    }

    mediaQuery.addEventListener("change", onStoreChange);

    return (): void =>
    {
        mediaQuery.removeEventListener("change", onStoreChange);
    };
}

function getSnapshot(): ResolvedThemeMode
{
    return getMediaQuery()?.matches === true ? ThemeModes.Dark : ThemeModes.Light;
}

function getServerSnapshot(): ResolvedThemeMode
{
    return ThemeModes.Light;
}

/** Returns the current system light/dark preference with SSR-safe subscription semantics. */
export function useSystemThemeMode(): ResolvedThemeMode
{
    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
