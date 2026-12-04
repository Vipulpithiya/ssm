import { DragDropProvider, type DragEndEvent } from "@dnd-kit/react";
import { useId, useMemo } from "react";
import { reorderDataGridColumn } from "#platform/controls/DataGrid/State/DataGridPreferenceState.ts";
import { DataGridCellKinds, type CompiledDataGridColumn } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import { DataGridDragContext, isDataGridDragData } from "./DataGridDragContext.ts";
import type { DataGridDragProviderProps } from "./DataGridDragProviderProps.ts";

function isTechnical(column: CompiledDataGridColumn | undefined): boolean
{
    return column?.kind === DataGridCellKinds.Action || column?.kind === DataGridCellKinds.Selection;
}

/** Shares pointer/touch/keyboard drag handling while keeping one grid's state isolated. */
export function DataGridDragProvider(props: DataGridDragProviderProps): React.JSX.Element
{
    const namespace = useId();
    const context = useMemo(() => ({ namespace }), [ namespace ]);
    const onDragEnd = (event: DragEndEvent): void =>
    {
        const source: unknown = event.operation.source?.data;
        const target: unknown = event.operation.target?.data;
        if (event.canceled || !isDataGridDragData(source) || !isDataGridDragData(target)
            || source.namespace !== namespace || target.namespace !== namespace)
        {
            return;
        }
        const column = props.columns.find((item) => item.propertyName === source.propertyName);
        if (column === undefined || column.hidden || source.propertyName === target.propertyName)
        {
            return;
        }
        if (target.area === "group" || target.area === "group-zone")
        {
            if (!column.groupable)
            {
                return;
            }
            const grouping = props.grouping.filter((id) => id !== source.propertyName);
            const targetIndex = target.area === "group-zone" ? grouping.length : props.grouping.indexOf(target.propertyName);
            grouping.splice(targetIndex < 0 ? grouping.length : targetIndex, 0, source.propertyName);
            props.onGroupingChange(grouping);
        }
        else if (source.area === target.area)
        {
            const targetColumn = props.columns.find((item) => item.propertyName === target.propertyName);
            if (isTechnical(column) || isTechnical(targetColumn))
            {
                return;
            }
            const next = reorderDataGridColumn(props.preferences, source.propertyName, target.propertyName);
            if (next !== props.preferences)
            {
                props.onPreferencesChange(next);
            }
        }
    };

    return <DataGridDragContext value={context}><DragDropProvider onDragEnd={onDragEnd}>{props.children}</DragDropProvider></DataGridDragContext>;
}
