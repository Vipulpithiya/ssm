import { createContext, useContext } from "react";

interface ColumnWindow
{
    readonly ids: ReadonlySet<string> | null;

    readonly gaps: ReadonlyMap<string, number>;

    readonly tail: number;

    readonly reveal: (columnId: string) => void;
}

/** Shared logical spacing for viewport columns and pinned cells. */
export const UnwindowedColumns: ColumnWindow = { ids: null, gaps: new Map(), tail: 0, reveal: (): void =>
{
    // All columns are already mounted.
} };

/** Shares one viewport across table sections without changing their logical coordinates. */
export const DataGridColumnWindowContext = createContext(UnwindowedColumns);

/** Reads mounted columns and the keyboard focus bridge. */
export function useDataGridColumnWindow(): ColumnWindow
{
    return useContext(DataGridColumnWindowContext);
}
