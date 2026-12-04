import type { SearchBoxProps } from "#platform/controls/SearchBox/SearchBoxProps.ts";

/** Defines the local draft callback for the grid's debounced search control. */
export interface DataGridSearchBoxProps extends SearchBoxProps
{
    /** Receives local keystrokes before the committed search changes. */
    readonly onDraftChange: (query: string) => void;
}
