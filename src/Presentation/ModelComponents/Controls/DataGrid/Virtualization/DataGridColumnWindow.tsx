import { ConfigProvider } from "antd";
import { defaultRangeExtractor, type Range } from "@tanstack/react-virtual";
import { useCallback, useContext, useLayoutEffect, useMemo, useSyncExternalStore } from "react";
import { VirtualViewportStore } from "#platform/shared/Virtualization/VirtualViewportStore.ts";
import { DataGridColumnWindowContext, UnwindowedColumns } from "./DataGridColumnWindowContext.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridColumnWindowProps } from "./DataGridColumnWindowProps.ts";

const EmptyColumns: readonly never[] = [];

/** Shares one horizontal viewport across headers, rows, footers and keyboard focus. */
export function DataGridColumnWindow<TRow extends DataGridRow>({ children, scrollElementRef, table }: DataGridColumnWindowProps<TRow>): React.JSX.Element
{
    const { direction } = useContext(ConfigProvider.ConfigContext);
    const center = table?.getCenterVisibleLeafColumns() ?? EmptyColumns;
    const start = table?.getStartVisibleLeafColumns() ?? EmptyColumns;
    const end = table?.getEndVisibleLeafColumns() ?? EmptyColumns;
    const enabled = center.length > 24;
    const subscribeFocus = useCallback((listener: () => void): (() => void) =>
    {
        const subscription = table?.atoms.cellSelection.subscribe(listener);

        return (): void => subscription?.unsubscribe();
    }, [ table ]);
    const getFocus = useCallback((): string => table?.getFocusedCell()?.column.id ?? "", [ table ]);
    const focusedId = useSyncExternalStore(subscribeFocus, getFocus, (): string => "");
    const focusedIndex = center.findIndex((column) => column.id === focusedId);
    const rangeExtractor = useCallback((range: Range): number[] =>
    {
        const indexes = defaultRangeExtractor(range);
        if (focusedIndex >= 0 && !indexes.includes(focusedIndex))
        {
            indexes.push(focusedIndex);
            indexes.sort((left, right) => left - right);
        }

        return indexes;
    }, [ focusedIndex ]);
    const store = useMemo(() => new VirtualViewportStore({
        count: center.length,
        enabled,
        estimateSize: (index): number => center[index]?.getSize() ?? 160,
        getItemKey: (index): string | number => center[index]?.id ?? index,
        scrollElementRef,
        horizontal: true,
        initialRect: { height: 0, width: 1024 },
        isRtl: direction === "rtl",
        overscan: 2,
        rangeExtractor,
        scrollMargin: start.reduce((width, column) => width + column.getSize(), 0),
        scrollPaddingStart: start.reduce((width, column) => width + column.getSize(), 0),
        scrollPaddingEnd: end.reduce((width, column) => width + column.getSize(), 0),
        useAnimationFrameWithResizeObserver: true,
    }), [ center, enabled, direction, rangeExtractor, start, end, scrollElementRef ]);
    const { items } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
    useLayoutEffect((): void =>
    {
        store.reconcile();
    });
    useLayoutEffect(() =>
    {
        store.measure();
        const subscription = table?.atoms.columnSizing.subscribe((): void =>
        {
            store.measure();
        });

        return (): void => subscription?.unsubscribe();
    }, [ table, store ]);
    const value = useMemo(() =>
    {
        if (!enabled || items.length === 0)
        {
            return UnwindowedColumns;
        }
        const ids = new Set([ ...start.map((column) => column.id), ...items.flatMap((item) => center[item.index] === undefined ? [] : [ center[item.index]?.id ?? "" ]), ...end.map((column) => column.id) ]);
        const gaps = new Map<string, number>();
        let pendingWidth = 0;
        for (const column of [ ...start, ...center, ...end ])
        {
            if (ids.has(column.id))
            {
                gaps.set(column.id, pendingWidth);
                pendingWidth = 0;
            }
            else
            {
                pendingWidth += column.getSize();
            }
        }

        return { ids, gaps, tail: pendingWidth, reveal: (columnId): void =>
        {
            const index = center.findIndex((column) => column.id === columnId);
            if (index >= 0)
            {
                store.scrollToIndex(index);
            }
        } };
    }, [ center, enabled, end, items, start, store ]);

    return <DataGridColumnWindowContext value={value}>{children}</DataGridColumnWindowContext>;
}
