import { constructRow, type Row, type RowModel, type Table } from "@tanstack/react-table";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridFeatures } from "./DataGridFeatures.ts";

/** Constructs only page rows; complete group membership remains in the dataset. */
export function createDataGridPageRowModel<TRow extends DataGridRow>(): (table: Table<DataGridFeatures<TRow>, TRow>) => () => RowModel<DataGridFeatures<TRow>, TRow>
{
    return (table) =>
    {
        let previous: typeof table.options.meta;
        let model: RowModel<DataGridFeatures<TRow>, TRow> = { rows: [], flatRows: [], rowsById: Object.fromEntries<Row<DataGridFeatures<TRow>, TRow>>([]) };

        return (): RowModel<DataGridFeatures<TRow>, TRow> =>
        {
            if (previous === table.options.meta)
            {
                return model;
            }
            previous = table.options.meta;
            const dataset = previous?.dataset;
            if (dataset !== undefined)
            {
                table.getRowsInDisplayOrder = dataset.getRowsInDisplayOrder.bind(dataset);
                table.getCellSelectionBounds = dataset.getCellSelectionBounds.bind(dataset);
                table.getCellSelectionMergeBounds = dataset.getCellSelectionMergeBounds.bind(dataset);
                table.getCellSelectionColumnIds = dataset.getCellSelectionColumnIds.bind(dataset);
                table.getCellSelectionColumnIndexes = dataset.getCellSelectionColumnIndexes.bind(dataset);
                table.getCellSelectionRowIds = dataset.getCellSelectionRowIds.bind(dataset);
                table.getFocusedCell = (): ReturnType<typeof dataset.getFocusedCell> => table.options.meta?.dataset === dataset ? dataset.getFocusedCell() : undefined;
                table.getSelectedCellCount = dataset.getSelectedCellCount.bind(dataset);
                table.getSelectedCellIds = dataset.getSelectedCellIds.bind(dataset);
                table.getSelectedCellRangesData = dataset.getSelectedCellRangesData.bind(dataset);
                table.setFocusedCell = dataset.setFocusedCell.bind(dataset);
                table.setCellSelection = dataset.setCellSelection.bind(dataset);
                table.selectCellRange = dataset.selectCellRange.bind(dataset);
                table.selectAllCells = dataset.selectAllCells.bind(dataset);
                table.moveCellSelection = dataset.moveCellSelection.bind(dataset);
                table.extendCellSelection = dataset.extendCellSelection.bind(dataset);
                table.resetCellSelection = dataset.resetCellSelection.bind(dataset);
            }
            const rows = (previous?.pageRows ?? []).map((source) =>
            {
                const row = constructRow(table, source.id, source.original, source.index, source.depth, [], source.parentId);
                row.getValue = source.getValue.bind(source);
                row.getDisplayIndex = source.getDisplayIndex.bind(source);
                row.getGroupingValue = source.getGroupingValue.bind(source);
                row.getIsGrouped = (): boolean => source.getIsGrouped();
                row.getLeafRows = source.getLeafRows.bind(source);
                row.getParentRow = source.getParentRow.bind(source);
                row.getParentRows = source.getParentRows.bind(source);
                row.getCanExpand = (): boolean => source.getCanExpand() && (!source.getIsGrouped() || row.getVisibleCells().length > 0 || source.subRows.some((child) => child.getIsGrouped()));
                row.toggleExpanded = source.toggleExpanded.bind(source);
                row.getToggleExpandedHandler = source.getToggleExpandedHandler.bind(source);
                row.getCanSelect = (): boolean => source.subRows.length === 0 && source.getCanSelect();
                if (source.groupingColumnId !== undefined)
                {
                    row.groupingColumnId = source.groupingColumnId;
                }
                row.groupingValue = source.groupingValue;

                return row;
            });
            model = { rows, flatRows: rows, rowsById: Object.fromEntries(rows.map((row) => [ row.id, row ])) };

            return model;
        };
    };
}
