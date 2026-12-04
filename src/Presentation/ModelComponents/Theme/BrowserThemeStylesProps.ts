import type { ResolvedThemeMode } from "./ThemeMode.ts";

/** Defines the provider scope for browser-native autofill and scrollbar styles. */
export interface BrowserThemeStylesProps
{
    readonly documentRoot: boolean;

    readonly mode: ResolvedThemeMode;

    readonly scopeClass: string;
}
