import { DataGridActionIds, resolveDataGridAction, type DataGridActionRegistry } from "#platform/controls/DataGrid/Contracts/DataGridActionRegistry.ts";
import { DataGridCellKinds, type CompiledDataGridColumn } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridActionColumn } from "./DataGridActionColumn.ts";
import { measureDataGridTextWidth } from "./MeasureDataGridColumnWidth.ts";

const ActionCellPadding = 24;
const ActionGap = 8;
const IconButtonWidth = 32;
const TextButtonPadding = 24;

/** Displays one Action column before selection and data while retaining its first stable property ID. */
export function normalizeDataGridColumns(columns: readonly CompiledDataGridColumn[]): readonly CompiledDataGridColumn[]
{
    let action: CompiledDataGridColumn | undefined;
    const selections: CompiledDataGridColumn[] = [];
    const ordinary: CompiledDataGridColumn[] = [];
    for (const column of columns)
    {
        if (column.hidden)
        {
            continue;
        }
        if (column.kind === DataGridCellKinds.Action)
        {
            action ??= column;
        }
        else if (column.kind === DataGridCellKinds.Selection)
        {
            selections.push(column);
        }
        else
        {
            ordinary.push(column);
        }
    }

    return [
        ...(action === undefined ? [] : [ { ...action, aggregate: false, displayName: "Action", groupable: false, propertyName: "grid:actions", searchable: false, sortable: false } ]),
        ...selections,
        ...ordinary,
    ];
}

/** Reserves stable space for the compiled action controls; auto-fit must retain this width. */
export function getDataGridActionColumnWidth<TRow extends DataGridRow = DataGridRow>(actionCount: number, columns: readonly DataGridActionColumn<TRow>[] = [], registry?: DataGridActionRegistry<TRow>, font?: string): number
{
    if (columns.length === 0)
    {
        return 50 + Math.max(1, actionCount) * 42;
    }

    let contentWidth = ActionCellPadding + Math.max(0, columns.length - 1) * ActionGap;
    for (const actionColumn of columns)
    {
        const actionId = actionColumn.column.actionId;
        const action = resolveDataGridAction(registry, actionId);
        const hasIcon = action?.icon !== undefined || actionId === DataGridActionIds.Edit || actionId === DataGridActionIds.Delete;
        contentWidth += hasIcon || action === undefined
            ? IconButtonWidth
            : Math.ceil(measureDataGridTextWidth(action.label, font)) + TextButtonPadding;
    }

    const headerWidth = Math.ceil(measureDataGridTextWidth("Action", font)) + ActionCellPadding;

    return Math.max(headerWidth, contentWidth);
}
