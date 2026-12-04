import { useContext } from "react";
import { PlatformThemeContext, type PlatformThemeContextValue } from "./PlatformThemeContext.ts";

/** Returns the current headless theme state and actions. */
export function usePlatformTheme(): PlatformThemeContextValue
{
    const context = useContext(PlatformThemeContext);
    if (context === null)
    {
        throw new Error("Platform theme context is unavailable. Add PlatformUiProvider or PlatformThemeProvider.");
    }

    return context;
}
