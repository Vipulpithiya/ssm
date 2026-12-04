import { elementScroll, observeElementOffset, observeElementRect, Virtualizer, type VirtualItem, type VirtualizerOptions } from "@tanstack/react-virtual";
import type { RefObject } from "react";

/** Native viewport configuration with lifecycle-owned DOM access. */
export type VirtualViewportOptions = Omit<VirtualizerOptions<HTMLDivElement, HTMLElement>, "getScrollElement" | "scrollToFn" | "observeElementOffset" | "observeElementRect" | "onChange"> & {
    readonly scrollElementRef: RefObject<HTMLDivElement | null>;
};

interface VirtualViewportSnapshot
{
    readonly items: readonly Readonly<VirtualItem>[];

    readonly totalSize: number;

    readonly viewportWidth: number;
}

/** Publishes immutable snapshots from the installed virtualizer while owning its observers. */
export class VirtualViewportStore
{
    private virtualizer: Virtualizer<HTMLDivElement, HTMLElement>;

    private options: VirtualViewportOptions;

    private readonly listeners = new Set<() => void>();

    private readonly initialSnapshot: VirtualViewportSnapshot;

    private snapshot: VirtualViewportSnapshot;

    private cleanup: (() => void) | undefined;

    private viewportWidth = 0;

    /** Prepares geometry without observing the DOM during rendering. */
    public constructor(options: VirtualViewportOptions)
    {
        this.options = options;
        this.virtualizer = this.createVirtualizer(0);
        this.snapshot = this.createSnapshot();
        this.initialSnapshot = this.snapshot;
    }

    private createVirtualizer(initialOffset: number): Virtualizer<HTMLDivElement, HTMLElement>
    {
        return new Virtualizer<HTMLDivElement, HTMLElement>(this.createOptions(initialOffset));
    }

    private createOptions(initialOffset: number): VirtualizerOptions<HTMLDivElement, HTMLElement>
    {
        return {
            ...this.options,
            getScrollElement: (): HTMLDivElement | null => this.options.scrollElementRef.current,
            initialOffset,
            scrollToFn: elementScroll,
            useAnimationFrameWithResizeObserver: true,
            observeElementOffset,
            observeElementRect: (instance, callback): (() => void) | undefined => observeElementRect(instance, (rect): void =>
            {
                this.viewportWidth = instance.scrollElement?.clientWidth ?? rect.width;
                callback(rect);
                this.publish();
            }),
            onChange: (): void =>
            {
                this.publish();
            },
        };
    }

    /** Returns one snapshot until geometry changes. */
    public readonly getSnapshot = (): VirtualViewportSnapshot => this.snapshot;

    /** Supplies matching initial geometry for server rendering. */
    public readonly getServerSnapshot = (): VirtualViewportSnapshot => this.initialSnapshot;

    /** Observes the viewport only while React has an active listener. */
    public readonly subscribe = (listener: () => void): (() => void) =>
    {
        this.listeners.add(listener);
        if (this.listeners.size === 1)
        {
            this.cleanup = this.virtualizer._didMount();
            this.reconcile();
        }

        return (): void =>
        {
            this.listeners.delete(listener);
            if (this.listeners.size === 0)
            {
                this.cleanup?.();
                this.cleanup = undefined;
            }
        };
    };

    /** Rebinds committed DOM refs and preserves existing scroll offsets. */
    public readonly reconcile = (): void =>
    {
        if (this.listeners.size === 0)
        {
            return;
        }
        const element = this.options.scrollElementRef.current;
        if (element !== null && this.virtualizer.scrollElement !== element)
        {
            const offset = this.options.horizontal === true ? Math.abs(element.scrollLeft) : element.scrollTop;
            if (this.virtualizer.scrollOffset !== offset)
            {
                this.cleanup?.();
                this.virtualizer = this.createVirtualizer(offset);
                this.cleanup = this.virtualizer._didMount();
            }
        }
        this.virtualizer._willUpdate();
        this.publish();
    };

    /** Reveals a logical row or column. */
    public readonly scrollToIndex = (index: number): void =>
    {
        this.virtualizer.scrollToIndex(index, { align: "auto" });
    };

    /** Updates committed records while retaining native measurement and scroll-anchor state. */
    public readonly setOptions = (options: VirtualViewportOptions): void =>
    {
        this.options = options;
        this.virtualizer.setOptions(this.createOptions(this.virtualizer.scrollOffset ?? 0));
        this.reconcile();
    };

    /** Reveals the end of a measured list through the native dynamic-size scrolling routine. */
    public readonly scrollToEnd = (): void =>
    {
        this.virtualizer.scrollToEnd();
    };

    /** Invalidates estimates after column sizing or font geometry changes. */
    public readonly measure = (): void =>
    {
        this.virtualizer.measure();
    };

    /** Measures a mounted variable-height row through the native observer. */
    public readonly measureElement = (element: HTMLElement | null): void =>
    {
        this.virtualizer.measureElement(element);
    };

    private createSnapshot(): VirtualViewportSnapshot
    {
        return Object.freeze({
            items: Object.freeze(this.virtualizer.getVirtualItems().map((item) => Object.freeze({ ...item }))),
            totalSize: this.virtualizer.getTotalSize(),
            viewportWidth: this.viewportWidth,
        });
    }

    private publish(): void
    {
        const items = this.virtualizer.getVirtualItems();
        const previous = this.snapshot;
        if (previous.totalSize === this.virtualizer.getTotalSize()
            && previous.viewportWidth === this.viewportWidth
            && previous.items.length === items.length
            && items.every((item, index): boolean =>
            {
                const before = previous.items[index];

                return before !== undefined && before.key === item.key && before.index === item.index && before.start === item.start && before.end === item.end && before.size === item.size && before.lane === item.lane;
            }))
        {
            return;
        }
        this.snapshot = this.createSnapshot();
        for (const listener of this.listeners)
        {
            listener();
        }
    }
}
