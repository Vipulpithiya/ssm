import type { CellSelectionEdges, RowSelectionState, Table } from "@tanstack/react-table";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";

interface IndexedSelectionRow<TRow extends DataGridRow>
{
    readonly row: TRow;

    readonly position: number;
}

/** Draws the perimeter of adjacent checked rows in current display order. */
export function getDataGridRowSelectionEdges(columnIndex: number, columnCount: number, previousSelected: boolean, nextSelected: boolean): CellSelectionEdges
{
    return { top: !previousSelected, bottom: !nextSelected, left: columnIndex === 0, right: columnIndex === columnCount - 1 };
}

/** Clears checked rows once when entering cell selection; range extension never calls this. */
export function clearDataGridCheckedRows<TRow extends DataGridRow>(table: Table<DataGridFeatures<TRow>, TRow>): void
{
    if (Object.values(table.atoms.rowSelection.get()).some(Boolean))
    {
        table.resetRowSelection(true);
    }
}

/** Indexes stable IDs once while preserving source order and repeated identifiers. */
export function indexDataGridSelectionRows<TRow extends DataGridRow>(rows: readonly TRow[], getRowKey: (row: TRow, rowIndex: number) => string, getSubRows?: (row: TRow) => readonly TRow[] | undefined): ReadonlyMap<string, readonly IndexedSelectionRow<TRow>[]>
{
    const result = new Map<string, IndexedSelectionRow<TRow>[]>();
    let position = 0;
    const visit = (records: readonly TRow[]): void =>
    {
        for (const [ index, row ] of records.entries())
        {
            const id = getRowKey(row, index);
            const entry = { row, position };
            const existing = result.get(id);
            if (existing === undefined)
            {
                result.set(id, [ entry ]);
            }
            else
            {
                existing.push(entry);
            }
            position += 1;
            const children = getSubRows?.(row);
            if (children !== undefined)
            {
                visit(children);
            }
        }
    };
    visit(rows);

    return result;
}

/** Resolves selected loaded records without revisiting the complete dataset. */
export function resolveDataGridSelectedRows<TRow extends DataGridRow>(index: ReadonlyMap<string, readonly IndexedSelectionRow<TRow>[]>, ids: readonly string[]): readonly TRow[]
{
    return ids.flatMap((id) => index.get(id) ?? []).toSorted((left, right) => left.position - right.position).map((entry) => entry.row);
}

/** Converts stable identifiers to TanStack selection state. */
export function toDataGridRowSelection(selectedRowIds: readonly string[]): RowSelectionState
{
    const result: RowSelectionState = {};
    for (const rowId of selectedRowIds)
    {
        result[rowId] = true;
    }

    return result;
}

/** Collects currently loaded selected records, including nested subrows. */
export function collectLoadedSelectedRows<TRow extends DataGridRow = DataGridRow>(rows: readonly TRow[], selectedRowIds: ReadonlySet<string>, getRowKey: (row: TRow, rowIndex: number) => string, getSubRows?: (row: TRow) => readonly TRow[] | undefined): readonly TRow[]
{
    const result: TRow[] = [];
    if (selectedRowIds.size === 0)
    {
        return result;
    }
    const visit = (currentRows: readonly TRow[]): void =>
    {
        for (let rowIndex = 0; rowIndex < currentRows.length; rowIndex += 1)
        {
            const row = currentRows[rowIndex];
            if (row !== undefined)
            {
                if (selectedRowIds.has(getRowKey(row, rowIndex)))
                {
                    result.push(row);
                }
                const subRows = getSubRows?.(row);
                if (subRows !== undefined)
                {
                    visit(subRows);
                }
            }
        }
    };
    visit(rows);

    return result;
}
