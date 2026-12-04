import { theme, type MappingAlgorithm, type ThemeConfig } from "antd";
import { ThemeDensities, ThemeModes, type ResolvedThemeMode, type ThemeDensity } from "./ThemeMode.ts";
import { getReadablePrimaryColor } from "./ThemeContrast.ts";

/** Describes the current Ant Design theme-mode context supplied to an application resolver. */
export interface PlatformThemeResolverContext
{
    /** Gets the concrete light or dark mode. */
    readonly resolvedMode: ResolvedThemeMode;

    /** Gets the current comfortable or compact density. */
    readonly density: ThemeDensity;
}

/** Creates an application-owned Ant Design configuration for the active mode. */
export type PlatformThemeResolver = (context: PlatformThemeResolverContext) => ThemeConfig;

/** Accepts either one Ant Design configuration or an application resolver. */
export type PlatformThemeConfiguration = ThemeConfig | PlatformThemeResolver;

function defaultAlgorithm(resolvedMode: ResolvedThemeMode): MappingAlgorithm
{
    return resolvedMode === ThemeModes.Dark ? theme.darkAlgorithm : theme.defaultAlgorithm;
}

function algorithms(configuration: ThemeConfig, context: PlatformThemeResolverContext): MappingAlgorithm | MappingAlgorithm[]
{
    const configured = configuration.algorithm ?? defaultAlgorithm(context.resolvedMode);
    const values = Array.isArray(configured) ? configured : [ configured ];

    return context.density === ThemeDensities.Compact && !values.includes(theme.compactAlgorithm) ? [ ...values, theme.compactAlgorithm ] : configured;
}

/** Resolves application parameters over shared visual defaults and native mode algorithms. */
export function resolveThemeConfiguration(configuration: PlatformThemeConfiguration | undefined, context: PlatformThemeResolverContext): ThemeConfig
{
    const supplied = typeof configuration === "function" ? configuration(context) : configuration ?? {};
    const algorithm = algorithms(supplied, context);
    const dark = context.resolvedMode === ThemeModes.Dark;
    const colors = theme.getDesignToken({ ...supplied, algorithm });
    const textAccent = dark ? colors.colorPrimaryTextHover : getReadablePrimaryColor(colors.colorPrimary);

    return {
        ...supplied,
        algorithm,
        token: {
            colorBorderSecondary: dark ? "#3a3a3a" : "#e2e2e2",
            colorTextTertiary: dark ? "#a6a6a6" : "#666666",
            colorLink: textAccent,
            colorLinkHover: textAccent,
            colorLinkActive: textAccent,
            boxShadowSecondary: dark ? "0 3px 10px rgb(0 0 0 / 24%)" : "0 3px 10px rgb(0 0 0 / 8%)",
            boxShadowTertiary: dark ? "0 2px 8px rgb(0 0 0 / 20%)" : "0 2px 8px rgb(0 0 0 / 5%)",
            ...supplied.token,
        },
        components: {
            ...supplied.components,
            Menu: { itemSelectedColor: textAccent, ...supplied.components?.Menu },
        },
    };
}
