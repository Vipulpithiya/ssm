import { createContext } from "react";

/** Isolates drag identities to one grid, including its portalled settings drawer. */
export interface DataGridDragContextValue
{
    readonly namespace: string;
}

/** Internal context; isolated controls remain usable without drag registration. */
export const DataGridDragContext = createContext<DataGridDragContextValue | null>(null);

/** Identifies a grid drag surface without accepting arbitrary application payloads. */
export type DataGridDragArea = "header" | "settings" | "group" | "group-zone";

/** Supplies bounded in-memory metadata to DnD Kit. */
export interface DataGridDragData
{
    readonly namespace: string;

    readonly area: DataGridDragArea;

    readonly propertyName: string;
}

/** Checks toolkit event metadata before changing column or grouping state. */
export function isDataGridDragData(value: unknown): value is DataGridDragData
{
    return typeof value === "object" && value !== null && "namespace" in value && typeof value.namespace === "string" && "propertyName" in value && typeof value.propertyName === "string" && "area" in value && (value.area === "header" || value.area === "settings" || value.area === "group" || value.area === "group-zone");
}
