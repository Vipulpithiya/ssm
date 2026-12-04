import type { ReactNode } from "react";
import type { CompiledDataGridColumn, DataGridCellKind } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";

/** Supplies one application-owned cell-rendering boundary. */
export interface DataGridCellRendererContext<TRow extends DataGridRow = DataGridRow>
{
    readonly column: CompiledDataGridColumn;

    readonly row: TRow;

    readonly rowIndex: number;

    readonly value: unknown;
}

/** Renders a custom application cell without changing platform parsing. */
export type DataGridCellRenderer<TRow extends DataGridRow = DataGridRow> = (context: DataGridCellRendererContext<TRow>) => ReactNode;

/** Registers renderers by exact property first and then by compiled cell kind. */
export interface DataGridCellRendererRegistry<TRow extends DataGridRow = DataGridRow>
{
    readonly byKind?: Partial<Readonly<Record<DataGridCellKind, DataGridCellRenderer<TRow>>>>;

    readonly byPropertyName?: Readonly<Record<string, DataGridCellRenderer<TRow>>>;
}

/** Resolves the most specific application renderer for a compiled column. */
export function resolveDataGridCellRenderer<TRow extends DataGridRow = DataGridRow>(registry: DataGridCellRendererRegistry<TRow> | undefined, column: CompiledDataGridColumn): DataGridCellRenderer<TRow> | undefined
{
    return registry?.byPropertyName?.[column.propertyName] ?? registry?.byKind?.[column.kind];
}
