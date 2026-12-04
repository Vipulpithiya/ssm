import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { VirtualViewportStore } from "#platform/shared/Virtualization/VirtualViewportStore.ts";
import type { VirtualGridBodyProps } from "./VirtualGridBodyProps.ts";

type VirtualGridStoreOptions<TRow extends DataGridRow> = Pick<VirtualGridBodyProps<TRow>, "rowHeight" | "headerHeight" | "viewportHeight" | "overscan" | "scrollElementRef"> & {
    readonly count: number;

    readonly getItemKey: (index: number) => React.Key;
};

/** Retains the grid's existing geometry contract through the shared native viewport. */
export class VirtualGridStore<TRow extends DataGridRow = DataGridRow> extends VirtualViewportStore
{
    /** Configures fixed grid rows and the sticky header offset. */
    public constructor(options: VirtualGridStoreOptions<TRow>)
    {
        super({ count: options.count, getItemKey: options.getItemKey, estimateSize: (): number => options.rowHeight, scrollMargin: options.headerHeight, scrollPaddingStart: options.headerHeight, initialRect: { height: options.viewportHeight, width: 0 }, overscan: options.overscan, scrollElementRef: options.scrollElementRef });
    }
}
