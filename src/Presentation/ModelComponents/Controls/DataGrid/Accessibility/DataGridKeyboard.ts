import type { KeyboardEvent } from "react";
import type { CellSelectionDirection, Table } from "@tanstack/react-table";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { clearDataGridCheckedRows } from "#platform/controls/DataGrid/Selection/DataGridSelectionState.ts";

const Directions: Readonly<Record<string, CellSelectionDirection>> = {
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowUp: "up",
};

/** Moves DOM focus to a logical cell, mounting its virtual row when necessary. */
export type DataGridCellFocusHandler = (rowId: string, columnId: string) => void;

/** Identifies controls whose native keyboard and pointer interactions belong to the control. */
export function isDataGridInteractiveTarget(target: EventTarget | null): boolean
{
    return target instanceof Element && target.closest('a,button,input,select,textarea,[contenteditable="true"],[role="button"],[role="menuitem"],[role="combobox"],[data-grid-interactive]') !== null;
}

function focusActiveCell<TRow extends DataGridRow = DataGridRow>(container: HTMLElement, table: Table<DataGridFeatures<TRow>, TRow>, focusCell: DataGridCellFocusHandler | undefined): void
{
    const range = table.atoms.cellSelection.get().at(-1);
    if (range !== undefined && focusCell !== undefined)
    {
        focusCell(range.focusRowId, range.focusColumnId);

        return;
    }
    queueMicrotask((): void =>
    {
        container.querySelector<HTMLElement>('td[tabindex="0"],[role=gridcell][tabindex="0"]')?.focus();
    });
}

/** Handles grid-scoped selection navigation without document-global hotkeys. */
export function handleDataGridKeyDown<TRow extends DataGridRow = DataGridRow>(event: KeyboardEvent<HTMLElement>, table: Table<DataGridFeatures<TRow>, TRow>, focusCell?: DataGridCellFocusHandler): void
{
    const target = event.target;
    if (event.defaultPrevented || isDataGridInteractiveTarget(target) || event.altKey)
    {
        return;
    }
    const direction = Directions[event.key];
    if (direction !== undefined && !event.ctrlKey && !event.metaKey)
    {
        event.preventDefault();
        clearDataGridCheckedRows(table);
        if (event.shiftKey)
        {
            table.extendCellSelection(direction);
        }
        else
        {
            table.moveCellSelection(direction);
        }
        focusActiveCell(event.currentTarget, table, focusCell);

        return;
    }
    if (event.key === "Escape")
    {
        table.resetCellSelection(true);

        return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "a")
    {
        event.preventDefault();
        clearDataGridCheckedRows(table);
        table.selectAllCells();

        return;
    }
    if (event.key === "Enter" && target instanceof HTMLElement)
    {
        const control = target.closest('td,[role="gridcell"]')?.querySelector<HTMLElement>("a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)");
        if (control !== undefined && control !== null)
        {
            event.preventDefault();
            control.click();
        }
    }
}
