import { ConfigProvider, type ConfigProviderProps } from "antd";
import { useCallback, useContext, useEffect, useId, useMemo, useState } from "react";
import { BrowserThemeStyles } from "./BrowserThemeStyles.tsx";
import { PlatformThemeContext, type PlatformThemeContextValue } from "./PlatformThemeContext.ts";
import { resolveThemeConfiguration } from "./ThemeConfiguration.ts";
import { ThemeDensities, ThemeModes, type ThemeDensity, type ThemeMode } from "./ThemeMode.ts";
import type { ThemePreferenceStorage, ThemePreferences } from "./ThemePreferenceStorage.ts";
import { useSystemThemeMode } from "./UseSystemThemeMode.ts";
import { resolveOverlayContainer } from "#platform/shared/Overlays/ResolveOverlayContainer.ts";

import type { PlatformThemeProviderProps } from "./PlatformThemeProviderProps.ts";

function readStoredPreferences(storage: ThemePreferenceStorage | undefined): ThemePreferences | null
{
    try
    {
        return storage?.read() ?? null;
    }
    catch
    {
        return null;
    }
}

function writeStoredPreferences(storage: ThemePreferenceStorage | undefined, preferences: ThemePreferences): void
{
    try
    {
        storage?.write(preferences);
    }
    catch
    {
        return;
    }
}

/** Provides controlled or uncontrolled theme state without owning customer persistence. */
export function PlatformThemeProvider(props: PlatformThemeProviderProps): React.JSX.Element
{
    const {
        children,
        defaultDensity,
        defaultMode,
        density: controlledDensity,
        direction,
        locale,
        mode: controlledMode,
        onDensityChange,
        onModeChange,
        storage,
        theme: suppliedTheme,
    } = props;
    const parentTheme = useContext(PlatformThemeContext);
    const inheritedPopupContainer = useContext(ConfigProvider.ConfigContext).getPopupContainer;
    const getPopupContainer = useCallback((triggerNode?: HTMLElement): HTMLElement => resolveOverlayContainer(triggerNode, inheritedPopupContainer), [ inheritedPopupContainer ]);
    const themeId = useId();
    const generatedThemeKey = `citl-theme-${themeId.replaceAll(":", "_")}`;
    const storedPreferences = useMemo(() => readStoredPreferences(storage), [ storage ]);
    const [ internalMode, setInternalMode ] = useState<ThemeMode>(() => storedPreferences?.mode ?? defaultMode ?? ThemeModes.System);
    const [ internalDensity, setInternalDensity ] = useState<ThemeDensity>(() => storedPreferences?.density ?? defaultDensity ?? ThemeDensities.Comfortable);
    const mode = controlledMode ?? internalMode;
    const density = controlledDensity ?? internalDensity;
    const systemMode = useSystemThemeMode();
    const resolvedMode = mode === ThemeModes.System ? systemMode : mode;

    const setMode = useCallback((nextMode: ThemeMode): void =>
    {
        if (controlledMode === undefined)
        {
            setInternalMode(nextMode);
        }
        onModeChange?.(nextMode);
    }, [ controlledMode, onModeChange ]);

    const setDensity = useCallback((nextDensity: ThemeDensity): void =>
    {
        if (controlledDensity === undefined)
        {
            setInternalDensity(nextDensity);
        }
        onDensityChange?.(nextDensity);
    }, [ controlledDensity, onDensityChange ]);

    const toggleMode = useCallback((): void =>
    {
        setMode(resolvedMode === ThemeModes.Dark ? ThemeModes.Light : ThemeModes.Dark);
    }, [ resolvedMode, setMode ]);

    useEffect((): void =>
    {
        writeStoredPreferences(storage, { density, mode });
    }, [ density, mode, storage ]);

    const contextValue = useMemo<PlatformThemeContextValue>(() => ({
        density,
        mode,
        resolvedMode,
        setDensity,
        setMode,
        toggleMode,
    }), [ density, mode, resolvedMode, setDensity, setMode, toggleMode ]);
    const antTheme = useMemo(() =>
    {
        const configuration = resolveThemeConfiguration(suppliedTheme, { density, resolvedMode });

        return { ...configuration, cssVar: { ...configuration.cssVar, key: configuration.cssVar?.key ?? generatedThemeKey } };
    }, [ density, generatedThemeKey, resolvedMode, suppliedTheme ]);
    const configProviderProps: ConfigProviderProps = {
        card: { styles: { root: { boxShadow: "var(--citl-surface-shadow)" } } },
        dropdown: { styles: { root: { border: "1px solid var(--citl-surface-border)", borderRadius: 8 } } },
        form: { requiredMark: true },
        getPopupContainer,
        modal: { styles: { container: { border: "1px solid var(--citl-surface-border)" } } },
        theme: antTheme,
    };
    if (direction !== undefined)
    {
        configProviderProps.direction = direction;
    }
    if (locale !== undefined)
    {
        configProviderProps.locale = locale;
    }

    return (
        <PlatformThemeContext value={contextValue}>
            <ConfigProvider {...configProviderProps}>
                <BrowserThemeStyles documentRoot={parentTheme === null} mode={resolvedMode} scopeClass={antTheme.cssVar.key} />
                {children}
            </ConfigProvider>
        </PlatformThemeContext>
    );
}
