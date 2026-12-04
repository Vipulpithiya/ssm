import type { ReactNode } from "react";
import type { DataGridLabels } from "#platform/controls/DataGrid/Contracts/DataGridLabels.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridActionRegistry } from "#platform/controls/DataGrid/Contracts/DataGridActionRegistry.ts";
import type { CompiledDataGridColumn, DataGridFormatOptions } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { DataGridConfiguration, DataGridPreferences } from "#platform/controls/DataGrid/Contracts/DataGridConfiguration.ts";
import type { DataGridExportContext, DataGridExportFormat, DataGridSelectionChange } from "#platform/controls/DataGrid/Contracts/DataGridInteractionContracts.ts";
import type { DataGridCellRendererRegistry } from "#platform/controls/DataGrid/Contracts/DataGridCellRenderer.ts";
import type { DataGridPreferenceStorage } from "#platform/controls/DataGrid/Persistence/DataGridPreferenceStorage.ts";
import type { DataGridQuery, DataGridQueryOverrides, DataGridSearchState } from "#platform/controls/DataGrid/Contracts/DataGridQuery.ts";

/** Configures the responsive virtual grid and its application-owned data/operations. */
export interface DataGridProps<TRow extends DataGridRow = DataGridRow>
{
    readonly actionRegistry?: DataGridActionRegistry<TRow>;

    readonly aggregateValues?: Readonly<Record<string, unknown>>;

    /** Increment after an intentional reload/save completes, not for background polling. */
    readonly autoFitRevision?: number;

    /** Legacy measurement hint; the grid now measures the complete current page. */
    readonly autoFitSampleSize?: number;

    readonly cellRenderers?: DataGridCellRendererRegistry<TRow>;

    readonly columns: readonly CompiledDataGridColumn[];

    readonly configuration?: DataGridConfiguration;

    readonly emptyDescription?: ReactNode;

    readonly errorActions?: ReactNode;

    readonly errorDescription?: ReactNode;

    readonly errorTitle?: ReactNode;

    /** Application-owned filters displayed in the attached grid header. */
    readonly filterContent?: ReactNode;

    readonly formatOptions?: DataGridFormatOptions;

    readonly getRowKey: (row: TRow, rowIndex: number) => string;

    readonly getSubRows?: (row: TRow) => readonly TRow[] | undefined;

    readonly height?: number;

    readonly initialQuery?: DataGridQueryOverrides;

    readonly initialSelectedRowIds?: readonly string[];

    readonly isRowSelectable?: (row: TRow, rowIndex: number) => boolean;

    readonly labels?: Partial<DataGridLabels<TRow>>;

    readonly loading?: boolean;

    readonly loadingDescription?: ReactNode;

    /** Receives custom formatting/measurement failures; previous widths are retained. */
    readonly onAutoFitError?: (error: unknown) => void;

    readonly onConfigurationChange?: (configuration: DataGridConfiguration) => void;

    readonly onCopyError?: (error: unknown) => void;

    readonly onExport?: (context: DataGridExportContext<TRow>, format: DataGridExportFormat) => void;

    /** Enables host-connected choices; existing consumers default to Excel. */
    readonly exportFormats?: readonly DataGridExportFormat[];

    /** Shows progress for the host-owned export operation. */
    readonly exporting?: boolean;

    /** Identifies busy formats independently; takes precedence over the legacy exporting flag. */
    readonly exportingFormats?: readonly DataGridExportFormat[];

    /** Prevents export when the host has no usable reference or rows are refreshing. */
    readonly exportDisabled?: boolean;

    readonly onFullscreenError?: (error: unknown) => void;

    readonly onPreferencesChange?: (preferences: DataGridPreferences) => void;

    readonly onQueryChange?: (query: DataGridQuery) => void;

    readonly onRefresh?: () => void;

    readonly onSearchChange?: (search: DataGridSearchState) => void;

    readonly onSelectionChange?: (selection: DataGridSelectionChange<TRow>) => void;

    readonly pageSizeOptions?: readonly number[];

    readonly partialDataDescription?: ReactNode;

    readonly preferenceStorage?: DataGridPreferenceStorage;

    readonly refreshing?: boolean;

    readonly rows: readonly TRow[];

    /** Query that produced rows in server mode; publish it together with those rows. */
    readonly rowsQuery?: DataGridQuery;

    readonly selectedRowIds?: readonly string[];

    readonly showGroupingPanel?: boolean;

    /** Hides the grid search box when an application-owned filter supplies the only search. */
    readonly showSearch?: boolean;

    readonly totalRowCount?: number;

    readonly writeClipboardText?: (text: string) => Promise<void>;
}
