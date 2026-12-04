import { createContext } from "react";
import type { ResolvedThemeMode, ThemeDensity, ThemeMode } from "./ThemeMode.ts";

/** Exposes headless theme state independently from the default renderer. */
export interface PlatformThemeContextValue
{
    /** Gets the persisted or controlled theme mode. */
    readonly mode: ThemeMode;

    /** Gets the concrete light or dark mode currently rendered. */
    readonly resolvedMode: ResolvedThemeMode;

    /** Gets the current UI density. */
    readonly density: ThemeDensity;

    /** Changes the theme mode. */
    readonly setMode: (mode: ThemeMode) => void;

    /** Changes the UI density. */
    readonly setDensity: (density: ThemeDensity) => void;

    /** Toggles between concrete light and dark modes. */
    readonly toggleMode: () => void;
}

/** Internal context consumed through `usePlatformTheme`. */
export const PlatformThemeContext = createContext<PlatformThemeContextValue | null>(null);
