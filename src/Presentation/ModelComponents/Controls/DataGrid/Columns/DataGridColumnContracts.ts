import type { MasterColumn, MasterValueStyle } from "#platform/shared/Data/MasterData.ts";

/** Supported compiled cell behavior. */
export const DataGridCellKinds = {
    Action: "action",
    Badge: "badge",
    Boolean: "boolean",
    Date: "date",
    DateTime: "dateTime",
    Duration: "duration",
    File: "file",
    Hidden: "hidden",
    Image: "image",
    Link: "link",
    Month: "month",
    Number: "number",
    Selection: "selection",
    Text: "text",
    Time: "time",
    Tooltip: "tooltip",
    Year: "year",
} as const;

/** Represents one compiled cell behavior. */
export type DataGridCellKind = typeof DataGridCellKinds[keyof typeof DataGridCellKinds];

/** Represents horizontal cell alignment. */
export type DataGridColumnAlignment = "center" | "left" | "right";

/** Immutable column behavior produced once before rendering rows. */
export interface CompiledDataGridColumn
{
    readonly actionId: string | null;

    readonly aggregate: boolean;

    readonly alignment: DataGridColumnAlignment;

    readonly decimalPlaces: number | null;

    /** Source definitions own formatting and layout. */
    readonly definition?: MasterColumn;

    readonly displayName: string;

    readonly groupable: boolean;

    readonly hidden: boolean;

    readonly kind: DataGridCellKind;

    readonly propertyName: string;

    readonly searchable: boolean;

    readonly sortable: boolean;

    /** Compiled ordered rules; operands are prepared once. */
    readonly valueStyles?: readonly CompiledDataGridValueStyle[];
}

/** Prepared style predicate and its unchanged display values. */
export interface CompiledDataGridValueStyle
{
    readonly matches: (value: unknown) => boolean;

    readonly style: MasterValueStyle;
}

/** Configures provider-neutral grid value formatting. */
export interface DataGridFormatOptions
{
    /** For explicit definitions, UTC components carry the server wall-clock fields. */
    readonly dateFormatter?: (value: Date, kind: CompiledDataGridColumn["kind"]) => string;

    readonly fallback?: string;

    /** Shared application locale; defaults to the browser locale. */
    readonly locale?: string;

    readonly numberFormatter?: (value: number, decimalPlaces: number, useGrouping: boolean) => string;
}
