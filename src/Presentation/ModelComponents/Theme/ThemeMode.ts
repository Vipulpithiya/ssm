/** Theme modes supported by the headless platform state. */
export const ThemeModes = {
    Dark: "dark",
    Light: "light",
    System: "system",
} as const;

/** Represents a persisted or controlled theme mode. */
export type ThemeMode = typeof ThemeModes[keyof typeof ThemeModes];

/** Represents the concrete light or dark mode rendered by Ant Design. */
export type ResolvedThemeMode = Exclude<ThemeMode, "system">;

/** UI density modes supported by the provider. */
export const ThemeDensities = {
    Comfortable: "comfortable",
    Compact: "compact",
} as const;

/** Represents the current UI density. */
export type ThemeDensity = typeof ThemeDensities[keyof typeof ThemeDensities];

/** Returns `true` for a supported persisted theme mode. */
export function isThemeMode(value: unknown): value is ThemeMode
{
    return value === ThemeModes.Dark || value === ThemeModes.Light || value === ThemeModes.System;
}

/** Returns `true` for a supported UI density. */
export function isThemeDensity(value: unknown): value is ThemeDensity
{
    return value === ThemeDensities.Comfortable || value === ThemeDensities.Compact;
}
