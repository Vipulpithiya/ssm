import type { ReactNode } from "react";

/** Established opaque action identifiers from dynamic column metadata. */
export const DataGridActionIds = {
    Approve: "APPROVE",
    Delete: "DELETE",
    Edit: "EDIT",
    Print: "PRINT",
    Register: "REGISTER",
    ResetPassword: "RESET_PASSWORD",
} as const;

/** Represents one established action identifier. */
export type DataGridActionId = typeof DataGridActionIds[keyof typeof DataGridActionIds];

/** Describes an application-owned action without embedding workflow rules in the grid. */
export interface DataGridActionDefinition<TRow>
{
    /** Uses the theme's destructive-action presentation; delete defaults to true. */
    readonly danger?: boolean;

    /** Disables the control according to application-supplied row policy. */
    readonly disabled?: (row: TRow) => boolean;

    /** Dispatches the application operation without adding grid-owned business rules. */
    readonly execute: (row: TRow, rowIndex: number) => void;

    /** Overrides the standard edit/delete icon while retaining the accessible label. */
    readonly icon?: ReactNode;

    /** Names the action in text, its tooltip and its accessible label. */
    readonly label: string;
}

/** Maps opaque identifiers to application-owned actions. */
export type DataGridActionRegistry<TRow> = Readonly<Record<string, DataGridActionDefinition<TRow>>>;

/** Resolves only explicitly registered actions, excluding inherited object properties. */
export function resolveDataGridAction<TRow>(registry: DataGridActionRegistry<TRow> | undefined, actionId: string | null): DataGridActionDefinition<TRow> | undefined
{
    return registry === undefined || actionId === null || !Object.hasOwn(registry, actionId) ? undefined : registry[actionId];
}
