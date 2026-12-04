import type { ConfigProviderProps } from "antd";
import type { ReactNode } from "react";
import type { PlatformThemeConfiguration } from "./ThemeConfiguration.ts";
import type { ThemeDensity, ThemeMode } from "./ThemeMode.ts";
import type { ThemePreferenceStorage } from "./ThemePreferenceStorage.ts";

/** Configures headless theme state and the default Ant Design theme renderer. */
export interface PlatformThemeProviderProps
{
    readonly children: ReactNode;

    readonly theme?: PlatformThemeConfiguration;

    readonly mode?: ThemeMode;

    readonly defaultMode?: ThemeMode;

    readonly density?: ThemeDensity;

    readonly defaultDensity?: ThemeDensity;

    readonly onModeChange?: (mode: ThemeMode) => void;

    readonly onDensityChange?: (density: ThemeDensity) => void;

    readonly storage?: ThemePreferenceStorage;

    readonly direction?: ConfigProviderProps["direction"];

    readonly locale?: ConfigProviderProps["locale"];
}
