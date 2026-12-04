import type { ReactNode } from "react";
import type { Table } from "@tanstack/react-table";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridLabels } from "#platform/controls/DataGrid/Contracts/DataGridLabels.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridExportFormat } from "#platform/controls/DataGrid/Contracts/DataGridInteractionContracts.ts";

/** Represents one guarded copy operation. */
export interface DataGridCopyAction
{
    readonly disabled: boolean;

    readonly key: string;

    readonly label: ReactNode;

    readonly onSelect: () => void;
}

/** Configures optional copy and export grid actions. */
export interface DataGridToolbarProps<TRow extends DataGridRow = DataGridRow>
{
    readonly copyActions: () => readonly DataGridCopyAction[];

    readonly filterContent?: ReactNode;

    readonly fullscreenLabel: ReactNode;

    /** Gives the grouping panel ownership of the separator below the toolbar. */
    readonly groupingPanelVisible: boolean;

    /** Shows group operations in the toolbar only while grouping is active. */
    readonly hasGrouping?: boolean;

    readonly labels: Required<DataGridLabels<TRow>>;

    /** Supplies mobile presentation state only when the responsive toggle is available. */
    readonly mobileList?: boolean | undefined;

    readonly onMobileListChange?: ((enabled: boolean) => void) | undefined;

    readonly onAutoFit: () => void;

    readonly onExport?: ((format: DataGridExportFormat) => void) | undefined;

    readonly exportFormats?: readonly DataGridExportFormat[] | undefined;

    readonly exporting?: boolean | undefined;

    readonly exportingFormats?: readonly DataGridExportFormat[] | undefined;

    readonly exportDisabled?: boolean | undefined;

    readonly onFullscreen?: (() => void) | undefined;

    readonly onRefresh?: (() => void) | undefined;

    readonly onReset: () => void;

    readonly onSettings: () => void;

    readonly refreshing?: boolean | undefined;

    readonly search?: ReactNode;

    readonly table: Table<DataGridFeatures<TRow>, TRow>;
}
