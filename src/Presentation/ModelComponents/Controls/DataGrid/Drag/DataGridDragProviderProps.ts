import type { ReactNode } from "react";
import type { CompiledDataGridColumn } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { DataGridPreferences } from "#platform/controls/DataGrid/Contracts/DataGridConfiguration.ts";

/** Configures one shared drag boundary around headers, group chips and settings. */
export interface DataGridDragProviderProps
{
    readonly children: ReactNode;

    readonly columns: readonly CompiledDataGridColumn[];

    readonly preferences: DataGridPreferences;

    readonly grouping: readonly string[];

    readonly onPreferencesChange: (preferences: DataGridPreferences) => void;

    readonly onGroupingChange: (grouping: readonly string[]) => void;
}
