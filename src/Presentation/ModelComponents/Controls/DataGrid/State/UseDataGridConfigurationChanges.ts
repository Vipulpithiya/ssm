import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { useCallback } from "react";
import type { DataGridConfiguration, DataGridPreferences, DataGridSearchMode } from "#platform/controls/DataGrid/Contracts/DataGridConfiguration.ts";
import { DefaultPlatformGridSettings } from "#platform/controls/DataGrid/Settings/Global/PlatformGridSettingsContext.ts";
import type { DataGridSearchState } from "#platform/controls/DataGrid/Contracts/DataGridQuery.ts";
import { createAutoFitResetPreferences, type DataGridResetAutoFitOptions } from "#platform/controls/DataGrid/Columns/AutoFitDataGridColumns.ts";

/** Connects settings actions to shared or standalone preference ownership. */
export interface DataGridConfigurationChangesOptions<TRow extends DataGridRow = DataGridRow>
{
    readonly baseConfiguration: DataGridConfiguration;

    readonly columnQueries: Readonly<Record<string, string>>;

    readonly commitSearch: (search: DataGridSearchState) => void;

    readonly globalQuery: string;

    readonly readGlobalDraft?: (() => string) | undefined;

    readonly onConfigurationChange?: ((configuration: DataGridConfiguration) => void) | undefined;

    readonly preferences: DataGridPreferences;

    /** Runs bounded sizing last against the restored default columns and complete supplied rows. */
    readonly resetAutoFit?: DataGridResetAutoFitOptions<TRow>;

    readonly resetPreferences: () => void;

    /** Clears filters, grouping, sorting and pagination in one query event. */
    readonly resetQuery?: ((mode: DataGridSearchMode) => void) | undefined;

    /** Prepares cleared drafts and guards pending callbacks before changing shared settings. */
    readonly resetSearch?: ((mode: DataGridSearchMode) => void) | undefined;

    /** Uses the host table's native expanded, row-selection and cell-selection reset APIs. */
    readonly resetTableState?: (() => void) | undefined;

    readonly setPreferences: (preferences: DataGridPreferences) => void;

    readonly settingsAreShared: boolean;
}

/** Commits settings without duplicating search events already published by the shared provider. */
export function useDataGridConfigurationChanges<TRow extends DataGridRow = DataGridRow>(options: DataGridConfigurationChangesOptions<TRow>): { readonly resetGridPreferences: () => void; readonly updateConfiguration: (nextConfiguration: DataGridConfiguration) => void; }
{
    const { baseConfiguration, columnQueries, commitSearch, globalQuery, readGlobalDraft, onConfigurationChange, preferences, resetAutoFit, resetPreferences, resetQuery, resetSearch, resetTableState, setPreferences, settingsAreShared } = options;
    const updateConfiguration = useCallback((nextConfiguration: DataGridConfiguration): void =>
    {
        setPreferences({ ...preferences, density: nextConfiguration.density, searchMode: nextConfiguration.searchMode, stripedRows: nextConfiguration.stripedRows });
        onConfigurationChange?.(nextConfiguration);
        if (!settingsAreShared)
        {
            commitSearch({ columnQueries, globalQuery: readGlobalDraft?.() ?? globalQuery, mode: nextConfiguration.searchMode });
        }
    }, [ columnQueries, commitSearch, globalQuery, readGlobalDraft, onConfigurationChange, preferences, setPreferences, settingsAreShared ]);
    const resetGridPreferences = useCallback((): void =>
    {
        const defaults = settingsAreShared ? { ...baseConfiguration, ...DefaultPlatformGridSettings } : baseConfiguration;
        resetSearch?.(defaults.searchMode);
        resetPreferences();
        resetTableState?.();
        onConfigurationChange?.(defaults);
        if (resetQuery !== undefined)
        {
            resetQuery(defaults.searchMode);
        }
        else if (!settingsAreShared)
        {
            commitSearch({ columnQueries, globalQuery, mode: defaults.searchMode });
        }
        if (resetAutoFit !== undefined)
        {
            setPreferences(createAutoFitResetPreferences(defaults, resetAutoFit));
        }
    }, [ baseConfiguration, columnQueries, commitSearch, globalQuery, onConfigurationChange, resetAutoFit, resetPreferences, resetQuery, resetSearch, resetTableState, setPreferences, settingsAreShared ]);

    return { resetGridPreferences, updateConfiguration };
}
