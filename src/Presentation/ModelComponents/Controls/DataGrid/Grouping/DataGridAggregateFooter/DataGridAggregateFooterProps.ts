import type { ReactNode } from "react";
import type { Column } from "@tanstack/react-table";
import type { CompiledDataGridColumn, DataGridFormatOptions } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";

/** Configures aggregate values for visible columns. */
export interface DataGridAggregateFooterProps<TRow extends DataGridRow = DataGridRow>
{
    readonly aggregateRows?: readonly TRow[];

    readonly aggregateValues?: Readonly<Record<string, unknown>> | undefined;

    readonly columns: readonly CompiledDataGridColumn[];

    readonly formatOptions?: DataGridFormatOptions | undefined;

    readonly label: ReactNode;

    readonly pinnedBackgroundColor: string;

    readonly searchAggregateRows?: readonly TRow[] | undefined;

    readonly searchLabel?: string | undefined;

    readonly tableColumns: readonly Column<DataGridFeatures<TRow>, TRow>[];
}
