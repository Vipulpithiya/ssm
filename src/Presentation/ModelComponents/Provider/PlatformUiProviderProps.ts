import type { PlatformThemeProviderProps } from "#platform/theme/PlatformThemeProviderProps.ts";
import type { ApplicationUpdateOptions } from "@citl/platform-core";

/** Configures the complete platform UI provider without requiring a separate grid provider. */
export interface PlatformUiProviderProps extends PlatformThemeProviderProps
{
    /** Enables the shared update dialog for the application's loaded frontend build. */
    readonly applicationUpdate?: ApplicationUpdateOptions;

    /** Optional application-scoped localStorage key for density, search mode and striped rows. */
    readonly gridSettingsStorageKey?: string;
}
