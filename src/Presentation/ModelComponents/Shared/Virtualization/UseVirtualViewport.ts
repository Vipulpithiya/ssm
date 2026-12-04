import { useCallback, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { defaultRangeExtractor } from "@tanstack/react-virtual";
import { VirtualViewportStore, type VirtualViewportOptions } from "./VirtualViewportStore.ts";

/** Immutable viewport geometry and commit-owned interaction handles. */
export interface VirtualViewportResult extends ReturnType<VirtualViewportStore["getSnapshot"]>
{
    /** Owns optional content preceding the scrolling records. */
    readonly header: RefObject<HTMLDivElement | null>;

    /** Reports the measured size of preceding content. */
    readonly headerHeight: number;

    /** Measures a mounted record element carrying data-index. */
    readonly measureElement: VirtualViewportStore["measureElement"];

    /** Owns the scrolling element. */
    readonly scrollElement: RefObject<HTMLDivElement | null>;

    /** Reveals the last record using native dynamic-size scrolling. */
    readonly scrollToEnd: VirtualViewportStore["scrollToEnd"];

    /** Retains the focused record and adjacent keyboard destinations. */
    readonly setFocusedKey: (key: string | number | null) => void;

    /** Indicates whether the record window is active. */
    readonly virtual: boolean;
}

/** Windows original records with native measurement, retained keyboard destinations and optional end anchoring. */
export function useVirtualViewport<TRecord>(records: readonly TRecord[], getKey: (record: TRecord) => string | number, estimateSize: number, gap: number, anchorToEnd: boolean): VirtualViewportResult
{
    const scrollElement = useRef<HTMLDivElement>(null);
    const header = useRef<HTMLDivElement>(null);
    const [ headerHeight, setHeaderHeight ] = useState(0);
    const [ focusedKey, setFocusedKey ] = useState<string | number | null>(null);
    const focusedIndex = useMemo(() => focusedKey === null ? -1 : records.findIndex((record) => getKey(record) === focusedKey), [ focusedKey, getKey, records ]);
    const rangeExtractor = useCallback<NonNullable<VirtualViewportOptions["rangeExtractor"]>>((range) =>
    {
        const indexes = defaultRangeExtractor(range);
        if (focusedIndex >= 0)
        {
            for (const index of [ focusedIndex - 1, focusedIndex, focusedIndex + 1 ])
            {
                if (index >= 0 && index < range.count && !indexes.includes(index))
                {
                    indexes.push(index);
                }
            }
            indexes.sort((left, right) => left - right);
        }

        return indexes;
    }, [ focusedIndex ]);
    const virtual = records.length > 50 || anchorToEnd && records.length > 0;
    const options = useMemo<VirtualViewportOptions>(() => ({
        count: records.length,
        enabled: virtual,
        estimateSize: (): number => estimateSize,
        getItemKey: (index): string | number =>
        {
            const record = records[index];

            return record === undefined ? index : getKey(record);
        },
        gap,
        anchorTo: anchorToEnd ? "end" : "start",
        initialRect: { height: 600, width: 0 },
        overscan: 5,
        rangeExtractor,
        scrollElementRef: scrollElement,
        scrollMargin: headerHeight,
    }), [ anchorToEnd, estimateSize, gap, getKey, headerHeight, rangeExtractor, records, virtual ]);
    const [ store ] = useState(() => new VirtualViewportStore(options));
    const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
    useLayoutEffect((): void =>
    {
        store.setOptions(options);
    }, [ options, store ]);
    useLayoutEffect(() =>
    {
        const element = header.current;
        if (element === null || !virtual)
        {
            return undefined;
        }
        setHeaderHeight(element.clientHeight);
        const observer = new ResizeObserver((entries): void =>
        {
            setHeaderHeight(entries[0]?.borderBoxSize[0]?.blockSize ?? element.clientHeight);
        });
        observer.observe(element);

        return (): void =>
        {
            observer.disconnect();
        };
    }, [ virtual ]);

    return { ...snapshot, header, headerHeight, measureElement: store.measureElement, scrollElement, scrollToEnd: store.scrollToEnd, setFocusedKey, virtual };
}
