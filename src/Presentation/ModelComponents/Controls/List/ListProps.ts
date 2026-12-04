import type { Key, ReactNode } from "react";

/** Configures the shared responsive list presentation. */
export interface ListProps<TItem>
{
    /** Optional bounded viewport height; large lists default to 480 pixels. */
    readonly height?: number;

    /** Content displayed when the list has no items. */
    readonly emptyDescription: ReactNode;

    /** Items displayed by the list. */
    readonly items: readonly TItem[];

    /** Renders one list item. */
    readonly renderItem: (item: TItem, index: number) => ReactNode;

    /** Stable item key property or selector. */
    readonly rowKey: keyof TItem | ((item: TItem) => Key);
}
