import { functionalUpdate, type RowSelectionState, type Updater } from "@tanstack/react-table";
import { useCallback, useMemo, useState } from "react";
import type { DataGridSelectionChange } from "#platform/controls/DataGrid/Contracts/DataGridInteractionContracts.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { indexDataGridSelectionRows, resolveDataGridSelectedRows, toDataGridRowSelection } from "./DataGridSelectionState.ts";

/** Configures controlled or uncontrolled stable-ID row selection. */
export interface UseDataGridRowSelectionOptions<TRow extends DataGridRow = DataGridRow>
{
    readonly getRowKey: (row: TRow, rowIndex: number) => string;

    readonly getSubRows?: ((row: TRow) => readonly TRow[] | undefined) | undefined;

    readonly initialSelectedRowIds?: readonly string[] | undefined;

    readonly onChange?: ((selection: DataGridSelectionChange<TRow>) => void) | undefined;

    readonly rows: readonly TRow[];

    readonly selectedRowIds?: readonly string[] | undefined;
}

/** Exposes TanStack state and loaded selection details. */
export interface UseDataGridRowSelectionResult<TRow extends DataGridRow = DataGridRow>
{
    readonly onRowSelectionChange: (updater: Updater<RowSelectionState>) => void;

    readonly rowSelection: RowSelectionState;

    readonly selectedRowIds: readonly string[];

    readonly selectedRows: readonly TRow[];
}

/** Owns selection state while preserving unloaded server-page identifiers. */
export function useDataGridRowSelection<TRow extends DataGridRow = DataGridRow>(options: UseDataGridRowSelectionOptions<TRow>): UseDataGridRowSelectionResult<TRow>
{
    const { getRowKey, getSubRows, initialSelectedRowIds, onChange, rows, selectedRowIds: controlledRowIds } = options;
    const [ internalSelection, setInternalSelection ] = useState<RowSelectionState>(() => toDataGridRowSelection(initialSelectedRowIds ?? []));
    const controlledSelection = useMemo(() => controlledRowIds === undefined ? undefined : toDataGridRowSelection(controlledRowIds), [ controlledRowIds ]);
    const rowSelection = controlledSelection ?? internalSelection;
    const selectedRowIds = useMemo(() => Object.keys(rowSelection).filter((id) => rowSelection[id] === true), [ rowSelection ]);
    const selectionActive = selectedRowIds.length > 0;
    const loadedIndex = useMemo(() => selectionActive ? indexDataGridSelectionRows(rows, getRowKey, getSubRows) : null, [ getRowKey, getSubRows, rows, selectionActive ]);
    const selectedRows = useMemo(() => loadedIndex === null ? [] : resolveDataGridSelectedRows(loadedIndex, selectedRowIds), [ loadedIndex, selectedRowIds ]);
    const onRowSelectionChange = useCallback((updater: Updater<RowSelectionState>): void =>
    {
        const nextSelection = functionalUpdate(updater, rowSelection);
        if (controlledRowIds === undefined)
        {
            setInternalSelection(nextSelection);
        }
        const nextSelectedRowIds = Object.keys(nextSelection).filter((id) => nextSelection[id] === true);
        onChange?.({
            selectedRowIds: nextSelectedRowIds,
            selectedRows: nextSelectedRowIds.length === 0 ? [] : resolveDataGridSelectedRows(loadedIndex ?? indexDataGridSelectionRows(rows, getRowKey, getSubRows), nextSelectedRowIds),
        });
    }, [ controlledRowIds, getRowKey, getSubRows, loadedIndex, onChange, rowSelection, rows ]);

    return { onRowSelectionChange, rowSelection, selectedRowIds, selectedRows };
}
