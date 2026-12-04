import { useDraggable, useDroppable } from "@dnd-kit/react";
import { KeyboardSensor, PointerActivationConstraints, PointerSensor } from "@dnd-kit/dom";
import { useCallback, useContext, useId } from "react";
import { DataGridDragContext, type DataGridDragArea } from "./DataGridDragContext.ts";

const HeaderSensors = [
    PointerSensor.configure({
        activationConstraints: (event) => event.pointerType === "touch"
            ? [ new PointerActivationConstraints.Delay({ value: 250, tolerance: 5 }) ]
            : [ new PointerActivationConstraints.Distance({ value: 5 }) ],
    }),
    KeyboardSensor.configure({ keyboardCodes: { ...KeyboardSensor.defaults.keyboardCodes, start: [ "Space" ] } }),
];

/** Exposes DnD refs for one header, settings row or grouping chip. */
export interface DataGridDragBinding
{
    readonly enabled: boolean;

    readonly dragging: boolean;

    readonly dropTarget: boolean;

    readonly ref: (element: HTMLElement | null) => void;

    readonly handleRef: (element: HTMLElement | null) => void;
}

/** Registers the header surface or a dedicated handle while keeping child controls independent. */
export function useDataGridDrag(propertyName: string, area: DataGridDragArea, disabled = false): DataGridDragBinding
{
    const context = useContext(DataGridDragContext);
    const localId = useId();
    const namespace = context?.namespace ?? localId;
    const enabled = context !== null && !disabled;
    const groupTarget = area === "group" || area === "group-zone";
    const data = { namespace, area, propertyName };
    const id = `${namespace}:${area}:${encodeURIComponent(propertyName)}`;
    const draggable = useDraggable({ id, data, type: `${namespace}:${area}`, disabled: !enabled || area === "group-zone", ...(area === "header" ? { sensors: HeaderSensors } : {}) });
    const droppable = useDroppable({
        id,
        data,
        disabled: !enabled,
        accept: groupTarget ? [ `${namespace}:header`, `${namespace}:settings`, `${namespace}:group` ] : `${namespace}:${area}`,
        collisionPriority: area === "group-zone" ? 0 : 1,
    });
    const { ref: sourceRef, handleRef } = draggable;
    const { ref: targetRef } = droppable;
    const ref = useCallback((element: HTMLElement | null): void =>
    {
        sourceRef(enabled && area !== "group-zone" ? element : null);
        targetRef(element);
    }, [ area, enabled, sourceRef, targetRef ]);

    return { enabled, dragging: draggable.isDragging, dropTarget: droppable.isDropTarget, ref, handleRef };
}
