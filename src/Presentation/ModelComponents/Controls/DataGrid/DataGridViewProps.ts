import type { Dispatch, RefObject, SetStateAction } from "react";
import type { Table, Row, HeaderGroup, Updater, ColumnVisibilityState } from "@tanstack/react-table";
import type { DataGridProps } from "./DataGridProps.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridConfiguration, DataGridPreferences } from "#platform/controls/DataGrid/Contracts/DataGridConfiguration.ts";
import type { DataGridLabels } from "#platform/controls/DataGrid/Contracts/DataGridLabels.ts";
import type { DataGridQuery } from "#platform/controls/DataGrid/Contracts/DataGridQuery.ts";
import type { CompiledDataGridColumn } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { DataGridColumnSetting } from "#platform/controls/DataGrid/Settings/DataGridSettingsDrawer/DataGridSettingsDrawerProps.ts";
import type { DataGridCopyAction } from "#platform/controls/DataGrid/Toolbar/DataGridToolbar/DataGridToolbarProps.ts";
import type { UseDataGridSearchResult } from "#platform/controls/DataGrid/Search/UseDataGridSearch.ts";
import type { UseDataGridRowSelectionResult } from "#platform/controls/DataGrid/Selection/UseDataGridRowSelection.ts";
import type { useDataGridPageAutoFit } from "#platform/controls/DataGrid/State/UseDataGridPageAutoFit.ts";
import type { createDataGridRowCounts } from "./DataGridInput.ts";

/** Supplies committed grid state and commands to its token-based visual composition. */
export interface DataGridViewProps<TRow extends DataGridRow>
{
    readonly input: DataGridProps<TRow>;

    readonly pending: boolean;

    readonly copyDisabled: boolean;

    readonly isCopyCurrent: () => boolean;

    readonly selectionState: UseDataGridRowSelectionResult<TRow>;

    readonly eligibleIds: ReadonlySet<string> | null;

    readonly pageAutoFit: ReturnType<typeof useDataGridPageAutoFit>;

    readonly displayColumns: readonly CompiledDataGridColumn[];

    readonly preferences: DataGridPreferences;

    readonly grouping: readonly string[];

    readonly setPreferences: (preferences: DataGridPreferences) => void;

    readonly changeGrouping: (grouping: readonly string[]) => void;

    readonly containerRef: RefObject<HTMLDivElement | null>;

    readonly table: Table<DataGridFeatures<TRow>, TRow>;

    readonly configuration: DataGridConfiguration;

    readonly labels: Required<DataGridLabels<TRow>>;

    readonly fullscreen: boolean;

    readonly fullscreenSupported: boolean;

    readonly toggleFullscreen: () => void;

    readonly autoFitAll: () => void;

    readonly resetGrid: () => void;

    readonly setSettingsOpen: Dispatch<SetStateAction<boolean>>;

    readonly searchState: UseDataGridSearchResult<TRow>;

    readonly dataGridQuery: DataGridQuery;

    readonly hasAggregates: boolean;

    readonly aggregateRows: readonly TRow[];

    readonly searchAggregateRows: readonly TRow[] | undefined;

    readonly visibleHeaderGroups: readonly HeaderGroup<DataGridFeatures<TRow>, TRow>[];

    readonly searching: boolean;

    readonly rowHeight: number;

    readonly rows: readonly Row<DataGridFeatures<TRow>, TRow>[];

    readonly rowCounts: ReturnType<typeof createDataGridRowCounts>;

    readonly viewportHeight: number | undefined;

    readonly settingsColumns: readonly DataGridColumnSetting[];

    readonly updateConfiguration: (configuration: DataGridConfiguration) => void;

    readonly settingsOpen: boolean;

    readonly setPage: (pageNumber: number, pageSize: number) => void;

    readonly handleColumnVisibilityChange: (updater: Updater<ColumnVisibilityState>) => void;

    readonly copyActions: () => readonly DataGridCopyAction[];
}
