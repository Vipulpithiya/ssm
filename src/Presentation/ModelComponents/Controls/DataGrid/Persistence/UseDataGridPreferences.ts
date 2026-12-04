import { useCallback, useContext, useMemo, useState, useSyncExternalStore } from "react";
import type { DataGridConfiguration, DataGridPreferences } from "#platform/controls/DataGrid/Contracts/DataGridConfiguration.ts";
import { DefaultPlatformGridSettings, PlatformGridSettingsContext } from "#platform/controls/DataGrid/Settings/Global/PlatformGridSettingsContext.ts";
import { sanitizeDataGridPreferences, type DataGridPreferenceStorage } from "./DataGridPreferenceStorage.ts";

/** Configures guarded grid-preference state. */
export interface UseDataGridPreferencesOptions
{
    /** Current display column identifiers. */
    readonly columnIds: readonly string[];

    /** Defaults used when persisted input is missing or invalid. */
    readonly configuration: DataGridConfiguration;

    readonly definitionDefaults?: DataGridPreferences | undefined;

    /** Current columns that support grouping. */
    readonly groupableColumnIds?: readonly string[];

    /** Receives guarded preference changes. */
    readonly onChange?: ((preferences: DataGridPreferences) => void) | undefined;

    /** Optional application-supplied persistence adapter. */
    readonly storage?: DataGridPreferenceStorage | undefined;
}

/** Exposes guarded preferences and commit/reset transitions. */
export interface UseDataGridPreferencesResult
{
    /** Current guarded preferences. */
    readonly preferences: DataGridPreferences;

    /** Restores configuration defaults for the active columns. */
    readonly resetPreferences: () => void;

    /** Replaces and persists guarded preferences. */
    readonly setPreferences: (preferences: DataGridPreferences) => void;

    /** Whether density, search mode and stripes are owned by the surrounding UI provider. */
    readonly settingsAreShared: boolean;
}

function readStorage(storage: DataGridPreferenceStorage | undefined): unknown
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

function noSubscription(): () => void
{
    return (): void => undefined;
}

function defaultSettings(): typeof DefaultPlatformGridSettings
{
    return DefaultPlatformGridSettings;
}

/** Owns failure-tolerant grid presentation state without storing business data. */
export function useDataGridPreferences(options: UseDataGridPreferencesOptions): UseDataGridPreferencesResult
{
    const { columnIds, configuration, definitionDefaults, groupableColumnIds, onChange, storage } = options;
    const sharedStore = useContext(PlatformGridSettingsContext);
    const sharedSettings = useSyncExternalStore(sharedStore?.subscribe ?? noSubscription, sharedStore?.getSnapshot ?? defaultSettings, defaultSettings);
    const [ stored, setStored ] = useState(() => ({ storage, value: readStorage(storage) }));
    if (stored.storage !== storage)
    {
        setStored({ storage, value: readStorage(storage) });
    }
    const storedPreferences = stored.value;
    const preferences = useMemo(() =>
    {
        const loaded = sanitizeDataGridPreferences(storedPreferences, columnIds, configuration, definitionDefaults);
        const groupable = new Set(groupableColumnIds);
        const local = groupableColumnIds === undefined ? loaded : { ...loaded, grouping: loaded.grouping?.filter((id) => groupable.has(id)) ?? [] };

        return sharedStore === null ? local : { ...local, ...sharedSettings };
    }, [ columnIds, configuration, definitionDefaults, groupableColumnIds, sharedSettings, sharedStore, storedPreferences ]);
    const setPreferences = useCallback((nextPreferences: DataGridPreferences): void =>
    {
        const guardedPreferences = sanitizeDataGridPreferences(nextPreferences, columnIds, configuration, definitionDefaults);
        sharedStore?.update(guardedPreferences);
        setStored({ storage, value: guardedPreferences });
        try
        {
            storage?.write(guardedPreferences);
        }
        catch
        {
            // Persistence failure must not break the grid.
        }
        onChange?.(guardedPreferences);
    }, [ columnIds, configuration, definitionDefaults, onChange, sharedStore, storage ]);
    const resetPreferences = useCallback((): void =>
    {
        const defaults = sharedStore === null ? configuration : { ...configuration, ...DefaultPlatformGridSettings };
        setPreferences(sanitizeDataGridPreferences(null, columnIds, defaults, definitionDefaults === undefined ? undefined : { ...definitionDefaults, density: defaults.density, searchMode: defaults.searchMode, stripedRows: defaults.stripedRows }));
    }, [ columnIds, configuration, definitionDefaults, setPreferences, sharedStore ]);

    return { preferences, resetPreferences, setPreferences, settingsAreShared: sharedStore !== null };
}
