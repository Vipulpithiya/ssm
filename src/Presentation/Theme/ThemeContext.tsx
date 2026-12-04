import { createContext, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from "react";

export type ThemeMode = "light" | "dark";

interface ThemeContextValue
{
    readonly theme: ThemeMode;
    readonly setTheme: (theme: ThemeMode) => void;
    readonly toggleTheme: () => void;
}

const ThemeStorageKey = "utclsdm.appearance.theme";
const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredTheme(): ThemeMode
{
    return globalThis.localStorage?.getItem(ThemeStorageKey) === "dark" ? "dark" : "light";
}

function applyTheme(theme: ThemeMode): void
{
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
}

export interface ThemeProviderProps
{
    readonly children: ReactNode;
}

/** Provides explicit Light/Dark application appearance with Light as the default. */
export function ThemeProvider({ children }: ThemeProviderProps): React.JSX.Element
{
    const [ theme, setThemeState ] = useState<ThemeMode>(readStoredTheme);

    useLayoutEffect(() =>
    {
        applyTheme(theme);
        globalThis.localStorage?.setItem(ThemeStorageKey, theme);
    }, [ theme ]);

    const value = useMemo<ThemeContextValue>(() => ({
        theme,
        setTheme: setThemeState,
        toggleTheme: (): void => setThemeState((current) => current === "light" ? "dark" : "light"),
    }), [ theme ]);

    return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme(): ThemeContextValue
{
    const value = useContext(ThemeContext);
    if (value === null)
    {
        throw new Error("useTheme must be used within ThemeProvider.");
    }

    return value;
}
