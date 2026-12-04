import { DataGridColumnHeader } from "#platform/controls/DataGrid/Columns/DataGridColumnHeader/DataGridColumnHeader.tsx";
import { DataGridCellKinds } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import { DataGridSelectionHeader } from "#platform/controls/DataGrid/Selection/DataGridSelectionHeader/DataGridSelectionHeader.tsx";
import { measureDataGridColumnWidth } from "./MeasureDataGridColumnWidth.ts";
import type { RenderDataGridColumnHeaderProps } from "./RenderDataGridColumnHeaderProps.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";

/** Uses a stable component identity while reading current per-column render metadata. */
export function renderDataGridColumnHeader<TRow extends DataGridRow = DataGridRow>(context: RenderDataGridColumnHeaderProps<TRow>): React.ReactNode
{
    const metadata = context.column.columnDef.meta;
    if (metadata === undefined)
    {
        return null;
    }
    const { column, minimumWidth, options } = metadata;
    if (column.kind === DataGridCellKinds.Selection)
    {
        return <DataGridSelectionHeader label={options.labels.selectAllRowsLabel} table={context.table} />;
    }
    if (column.kind === DataGridCellKinds.Action)
    {
        return <span style={{ textAlign: "center", width: "100%" }}>{column.displayName}</span>;
    }

    return (
        <DataGridColumnHeader
            column={column}
            labels={options.labels}
            pinned={context.column.getIsPinned()}
            grouped={context.column.getIsGrouped()}
            groupLabel={context.column.getIsGrouped() ? options.labels.ungroupColumnLabel(column) : options.labels.groupColumnLabel(column)}
            onAutoFit={(font): void =>
            {
                const records: TRow[] = [];
                for (const row of context.table.getRowModel().rows)
                {
                    if (!row.getIsGrouped())
                    {
                        records.push(row.original);
                    }
                }
                const width = measureDataGridColumnWidth(column, records, {
                    entirePage: true,
                    ...(options.formatOptions === undefined ? {} : { formatOptions: options.formatOptions }),
                    ...((font ?? options.font) === undefined ? {} : { font: font ?? options.font }),
                });
                context.table.setColumnSizing((current) => ({ ...current, [column.propertyName]: width }));
            }}
            onSearch={options.onColumnSearch}
            onSearchChange={options.onColumnSearchChange}
            onGroup={(): void =>
            {
                context.column.toggleGrouping();
            }}
            onResizeBy={(delta): void =>
            {
                const width = Math.max(minimumWidth, context.column.getSize() + delta);
                context.table.setColumnSizing((current) => ({ ...current, [column.propertyName]: width }));
            }}
            onResizeMouseDown={(event): void =>
            {
                context.header.getResizeHandler()(event);
            }}
            onResizeTouchStart={(event): void =>
            {
                context.header.getResizeHandler()(event);
            }}
            onSort={(additive): void =>
            {
                context.column.toggleSorting(undefined, additive);
            }}
            onSortDirection={(direction): void =>
            {
                if (direction === false)
                {
                    context.column.clearSorting();
                }
                else
                {
                    context.column.toggleSorting(direction === "desc", true);
                }
            }}
            onPin={(position): void =>
            {
                context.column.pin(position);
            }}
            query={options.columnQueries[column.propertyName] ?? ""}
            searchDelayMilliseconds={options.configuration.searchDelayMilliseconds}
            searchLabel={options.labels.columnSearchLabel(column)}
            searchMode={options.configuration.searchMode}
            resizeLabel={options.labels.resizeColumnLabel(column)}
            sortDirection={context.column.getIsSorted()}
            sortIndex={context.column.getSortIndex()}
            sortCount={options.sortCount ?? 0}
            sortLabel={options.labels.sortLabel(column, context.column.getIsSorted(), context.column.getSortIndex())}
        />
    );
}
