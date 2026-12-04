import type { DataGridActionRegistry } from "#platform/controls/DataGrid/Contracts/DataGridActionRegistry.ts";
import type { DataGridCellRendererRegistry } from "#platform/controls/DataGrid/Contracts/DataGridCellRenderer.ts";
import type { CompiledDataGridColumn, DataGridFormatOptions } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { DataGridConfiguration } from "#platform/controls/DataGrid/Contracts/DataGridConfiguration.ts";
import type { DataGridLabels } from "#platform/controls/DataGrid/Contracts/DataGridLabels.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";

/** Supplies stable renderer state while compiling TanStack column definitions. */
export interface CreateDataGridColumnsOptions<TRow extends DataGridRow = DataGridRow>
{
    /** Optional application-owned action implementations. */
    readonly actionRegistry?: DataGridActionRegistry<TRow> | undefined;

    /** Optional application-owned cell renderer overrides. */
    readonly cellRenderers?: DataGridCellRendererRegistry<TRow> | undefined;

    /** Draft per-column search text. */
    readonly columnQueries: Readonly<Record<string, string>>;

    /** Compiled dynamic column metadata. */
    readonly columns: readonly CompiledDataGridColumn[];

    /** Active processing, search and density settings. */
    readonly configuration: DataGridConfiguration;

    /** Theme-resolved semibold header font used for minimum width and bounded auto-fit measurement. */
    readonly font?: string;

    /** Optional application-owned value formatters. */
    readonly formatOptions?: DataGridFormatOptions | undefined;

    /** Localizable renderer labels. */
    readonly labels: DataGridLabels<TRow>;

    /** Commits a debounced per-column search. */
    readonly onColumnSearch: (propertyName: string, query: string) => void;

    /** Updates visible per-column search text. */
    readonly onColumnSearchChange: (propertyName: string, query: string) => void;

    /** Current filtered client rows or current server page. */
    readonly rows: readonly TRow[];

    /** Highlight tokens indexed by property name. */
    readonly searchTokens: Readonly<Record<string, readonly string[]>>;

    /** Number of active sort keys for compact order indicators. */
    readonly sortCount?: number;
}
