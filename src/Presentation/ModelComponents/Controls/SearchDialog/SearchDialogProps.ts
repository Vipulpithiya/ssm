import type { ReactNode } from "react";

/** Represents a value that can identify one search-dialog result. */
export type SearchDialogKey = string | number;

/** Represents one plain search-dialog result. */
export interface SearchDialogItem<TKey extends SearchDialogKey = SearchDialogKey>
{
    readonly description?: string;

    readonly key: TKey;

    readonly searchValues?: readonly unknown[];

    readonly title: string;
}

/** Configures a local or application-owned remote search dialog. */
export interface SearchDialogProps<TKey extends SearchDialogKey = SearchDialogKey>
{
    readonly busy?: boolean;

    /** Uses a compact search-only dialog with a wide centered input. */
    readonly compact?: boolean;

    /** Controls whether results are shown before entering a query. Defaults to true. */
    readonly showResultsOnEmpty?: boolean;

    readonly emptyDescription: ReactNode;

    readonly items: readonly SearchDialogItem<TKey>[];

    readonly onClose: () => void;

    readonly onSearch?: (query: string) => void;

    readonly onSelect: (item: SearchDialogItem<TKey>) => void;

    readonly open: boolean;

    readonly searchDelayMilliseconds?: number;

    readonly searchLabel: string;

    readonly searchMode?: "local" | "remote";

    readonly title: ReactNode;
}
