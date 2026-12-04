import { functionalUpdate, type GroupingState, type PaginationState, type SortingState, type Table, type Updater } from "@tanstack/react-table";
import type { DataGridQuery, DataGridSort } from "#platform/controls/DataGrid/Contracts/DataGridQuery.ts";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";

/** Expands group levels without adding empty record rows when all source columns are hidden. */
export function expandDataGridGroups<TRow extends DataGridRow = DataGridRow>(table: Table<DataGridFeatures<TRow>, TRow>): void
{
    if (table.getVisibleLeafColumns().length > 0)
    {
        if (table.options.meta?.groupRows === undefined)
        {
            table.toggleAllRowsExpanded(true);
        }
        else if (table.options.meta.groupRows.some((row) => row.getCanExpand()))
        {
            table.setExpanded(true);
        }

        return;
    }
    const expanded: Record<string, boolean> = {};
    for (const row of table.options.meta?.groupRows ?? table.getGroupedRowModel().flatRows)
    {
        if (row.getIsGrouped() && row.subRows.some((child) => child.getIsGrouped()))
        {
            expanded[row.id] = true;
        }
    }
    table.setExpanded(expanded);
}

/** Converts the platform's one-based query page to TanStack state. */
export function toTablePagination(query: DataGridQuery): PaginationState
{
    return { pageIndex: query.pageNumber - 1, pageSize: query.pageSize };
}

/** Converts platform sort contracts to TanStack state. */
export function toTableSorting(sorting: readonly DataGridSort[]): SortingState
{
    return sorting.map((sort) => ({ desc: sort.descending, id: sort.propertyName }));
}

/** Converts provider-neutral grouping property names to TanStack state. */
export function toTableGrouping(grouping: readonly string[]): GroupingState
{
    return [ ...grouping ];
}

/** Resolves a TanStack pagination update into one-based platform values. */
export function resolveTablePagination(updater: Updater<PaginationState>, current: PaginationState): { readonly pageNumber: number; readonly pageSize: number }
{
    const next = functionalUpdate(updater, current);

    return { pageNumber: next.pageIndex + 1, pageSize: next.pageSize };
}

/** Resolves a TanStack sorting update into provider-neutral platform values. */
export function resolveTableSorting(updater: Updater<SortingState>, current: SortingState): readonly DataGridSort[]
{
    return functionalUpdate(updater, current).map((sort) => ({ descending: sort.desc, propertyName: sort.id }));
}

/** Resolves a TanStack grouping update into provider-neutral property names. */
export function resolveTableGrouping(updater: Updater<GroupingState>, current: GroupingState): readonly string[]
{
    return functionalUpdate(updater, current);
}
