/** Every Grid action is identified by the database Menu_Action_Route QString. */
export type DataGridRow = Readonly<Record<string, unknown>>;

export type DataGridCommandKind = "edit" | "delete" | "print" | "reset-password";

export interface DataGridCommand {
    readonly kind: DataGridCommandKind;
    readonly key: string;
    readonly row: DataGridRow;
}

export interface DataGridColumn {
    readonly field: string;
    readonly heading: string;
    readonly prefix: string;
    readonly kind: "text" | "number" | "date" | "boolean" | "image" | "checkbox" | "hidden" | "action" | "link";
    readonly align: "Left" | "Center" | "Right";
    readonly decimals: number | null;
    readonly total: boolean;
    readonly command: DataGridCommandKind | null;
}

export interface DataGridConfiguration {
    readonly code: string;
    readonly heading: string;
    readonly frozenColumns: number;
    readonly columns: readonly string[];
    readonly editRoute: string | null;
}

export interface DataGridResult {
    readonly configuration: DataGridConfiguration;
    readonly rows: readonly DataGridRow[];
}
