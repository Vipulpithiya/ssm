import { App as AntDesignApp } from "antd";
import { useMemo } from "react";
import { PlatformThemeProvider } from "#platform/theme/PlatformThemeProvider.tsx";
import { PlatformUiContext } from "./PlatformUiContext.ts";
import { PlatformGridSettingsContext } from "#platform/controls/DataGrid/Settings/Global/PlatformGridSettingsContext.ts";
import { PlatformGridSettingsStore } from "#platform/controls/DataGrid/Settings/Global/PlatformGridSettingsStore.ts";
import type { PlatformUiProviderProps } from "./PlatformUiProviderProps.ts";
import { ShortcutManager } from "#platform/provider/Shortcuts/ShortcutManager.tsx";
import { ApplicationUpdateDialog } from "#platform/provider/ApplicationUpdate/ApplicationUpdateDialog.tsx";

/** Preserves the provider options export while keeping its contract separate from implementation. */
export type { PlatformUiProviderProps } from "./PlatformUiProviderProps.ts";

/** Provides theme and Ant Design application contexts for default renderers. */
export function PlatformUiProvider(props: PlatformUiProviderProps): React.JSX.Element
{
    const { applicationUpdate, gridSettingsStorageKey, ...themeProps } = props;
    const gridSettings = useMemo(() => new PlatformGridSettingsStore(gridSettingsStorageKey), [ gridSettingsStorageKey ]);

    return (
        <PlatformThemeProvider {...themeProps}>
            <AntDesignApp>
                <PlatformUiContext value={true}><PlatformGridSettingsContext value={gridSettings}><ShortcutManager>{props.children}{applicationUpdate === undefined ? null : <ApplicationUpdateDialog options={applicationUpdate} />}</ShortcutManager></PlatformGridSettingsContext></PlatformUiContext>
            </AntDesignApp>
        </PlatformThemeProvider>
    );
}
