import { createDataGridQuery, hasDataGridSearch, type DataGridQuery } from "#platform/controls/DataGrid/Contracts/DataGridQuery.ts";
import type { DataGridConfiguration } from "#platform/controls/DataGrid/Contracts/DataGridConfiguration.ts";
import type { DataGridProps } from "./DataGridProps.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { Row } from "@tanstack/react-table";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";

interface DataGridProcessingOptions<TRow extends DataGridRow = DataGridRow>
{
    readonly enableRowSelection: (row: Row<DataGridFeatures<TRow>, TRow>) => boolean;

    readonly getSubRows?: NonNullable<DataGridProps<TRow>["getSubRows"]>;

    readonly manualGrouping: boolean;

    readonly manualPagination: boolean;

    readonly manualSorting: boolean;

    readonly rowCount?: number;
}

/** Keeps client/server processing and application-protected row selection consistent. */
export function createDataGridProcessingOptions<TRow extends DataGridRow = DataGridRow>(props: { readonly getSubRows?: DataGridProps<TRow>["getSubRows"]; readonly isRowSelectable?: DataGridProps<TRow>["isRowSelectable"] }, server: boolean, totalRowCount: number): DataGridProcessingOptions<TRow>
{
    return {
        enableRowSelection: (row): boolean => row.subRows.length === 0 && (props.isRowSelectable?.(row.original, row.index) ?? true),
        ...(props.getSubRows === undefined ? {} : { getSubRows: props.getSubRows }),
        manualGrouping: server,
        manualPagination: server,
        manualSorting: server,
        ...(server ? { rowCount: totalRowCount } : {}),
    };
}

/** Applies the active search presentation to the initial consumer query. */
export function createDataGridInitialQuery<TRow extends DataGridRow = DataGridRow>(props: DataGridProps<TRow>, configuration: DataGridConfiguration, settingsAreShared = false, grouping: readonly string[] = []): DataGridQuery
{
    return createDataGridQuery({
        ...props.initialQuery,
        grouping: props.initialQuery?.grouping ?? grouping,
        search: props.initialQuery?.search === undefined
            ? { columnQueries: {}, globalQuery: "", mode: configuration.searchMode }
            : { ...props.initialQuery.search, mode: settingsAreShared ? configuration.searchMode : props.initialQuery.search.mode },
    });
}

/** Keeps client match counts distinct from a validated server-wide row count. */
export function countDataGridRows<TRow extends DataGridRow = DataGridRow>(props: DataGridProps<TRow>, filteredCount: number, mode: DataGridConfiguration["processingMode"]): number
{
    if (mode === "client")
    {
        return filteredCount;
    }
    const count = props.totalRowCount ?? props.rows.length;

    return Number.isFinite(count) ? Math.max(0, Math.trunc(count)) : props.rows.length;
}

/** Resolves pagination and accessible row counts from the same processing mode and grouping state. */
export function createDataGridRowCounts<TRow extends DataGridRow = DataGridRow>(props: DataGridProps<TRow>, query: DataGridQuery, totalRowCount: number, filteredCount: number, server: boolean, hasAggregates = props.columns.some((column) => column.aggregate)): { readonly accessibleTotalRows: number | undefined; readonly footerRowCount: number; readonly rowIndexOffset: number; readonly sourceRowCount: number; readonly visibleRowCount: number }
{
    const ungrouped = query.grouping.length === 0;

    return {
        accessibleTotalRows: ungrouped ? totalRowCount : undefined,
        rowIndexOffset: ungrouped ? (query.pageNumber - 1) * query.pageSize : 0,
        footerRowCount: hasAggregates ? !server && hasDataGridSearch(query.search) ? 2 : 1 : 0,
        sourceRowCount: server ? totalRowCount : props.rows.length,
        visibleRowCount: server ? props.rows.length : filteredCount,
    };
}
