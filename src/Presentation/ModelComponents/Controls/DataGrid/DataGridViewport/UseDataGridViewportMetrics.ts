import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { theme } from "antd";
import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { DataGridViewportProps } from "./DataGridViewportProps.ts";

const EmptyContentHeight = 160;
const MinimumVisibleRows = 10;

interface ViewportMetrics
{
    readonly error: boolean;

    readonly empty: boolean;

    readonly footerHeight: number;

    readonly emptyBodyHeight: number;

    readonly rowOffset: number;

    readonly rowCount: number;

    readonly columnCount: number;

    readonly attachScrollElement: (element: HTMLDivElement | null) => void;

    readonly frameRef: RefObject<HTMLDivElement | null>;

    readonly headerHeight: number;

    readonly headerRef: RefObject<HTMLTableSectionElement | null>;

    readonly scrollElement: HTMLDivElement | null;

    readonly scrollElementRef: RefObject<HTMLDivElement | null>;

    readonly viewportHeight: number;

    readonly scrollbarHeight: number;
}

function resolveHeight(explicitHeight: number | undefined, automaticHeight: number): number
{
    return explicitHeight !== undefined && Number.isFinite(explicitHeight) && explicitHeight > 0 ? explicitHeight : automaticHeight;
}

function contentHeight<TRow extends DataGridRow = DataGridRow>(props: DataGridViewportProps<TRow>, headerHeight: number, scrollbarHeight: number): number
{
    const bodyHeight = props.rows.length === 0 ? EmptyContentHeight : props.rows.length * props.rowHeight;

    return headerHeight + bodyHeight + (props.footerRowCount ?? 0) * 32 + scrollbarHeight;
}

/** Measures the scroll container and owns all resize subscriptions and their cleanup. */
export function useDataGridViewportMetrics<TRow extends DataGridRow = DataGridRow>(props: DataGridViewportProps<TRow>): ViewportMetrics
{
    const { token } = theme.useToken();
    const frameRef = useRef<HTMLDivElement>(null);
    const scrollElementRef = useRef<HTMLDivElement>(null);
    const [ scrollElement, setScrollElement ] = useState<HTMLDivElement | null>(null);
    const headerRef = useRef<HTMLTableSectionElement>(null);
    const [ automaticHeight, setAutomaticHeight ] = useState(480);
    const [ headerHeight, setHeaderHeight ] = useState(props.headerGroups.length * props.rowHeight);
    const [ scrollbarHeight, setScrollbarHeight ] = useState(0);
    const minimumBodyHeight = Math.max(EmptyContentHeight, props.rowHeight * MinimumVisibleRows);
    const minimumHeight = headerHeight + minimumBodyHeight + (props.footerRowCount ?? 0) * 32 + 2 + scrollbarHeight;
    const viewportHeight = resolveHeight(props.viewportHeight, Math.min(Math.max(automaticHeight, minimumHeight), contentHeight(props, headerHeight, scrollbarHeight)));
    const attachScrollElement = useCallback((element: HTMLDivElement | null): void =>
    {
        scrollElementRef.current = element;
        setScrollElement(element);
    }, []);
    useLayoutEffect(() =>
    {
        const frame = frameRef.current;
        const measuredScrollElement = scrollElementRef.current;
        if (frame === null || measuredScrollElement === null)
        {
            return undefined;
        }
        const measure = (): void =>
        {
            const measuredHeader = headerRef.current?.getBoundingClientRect().height ?? 0;
            setHeaderHeight(measuredHeader > 0 ? Math.ceil(measuredHeader) : props.headerGroups.length * props.rowHeight);
            const horizontalScrollbar = measuredScrollElement.clientHeight > 0 ? Math.max(0, measuredScrollElement.offsetHeight - measuredScrollElement.clientHeight) : 0;
            setScrollbarHeight(horizontalScrollbar);
            if (props.viewportHeight === undefined)
            {
                let followingHeight = 0;
                for (let sibling = frame.nextElementSibling; sibling !== null; sibling = sibling.nextElementSibling)
                {
                    followingHeight += sibling.getBoundingClientRect().height + token.marginSM;
                }
                const bottom = window.visualViewport?.height ?? window.innerHeight;
                const height = Math.max(props.rowHeight * 2, Math.floor(bottom - measuredScrollElement.getBoundingClientRect().top - followingHeight - token.marginLG * 2));
                setAutomaticHeight(height);
            }
        };
        let pendingFrame: number | null = null;
        const scheduleMeasure = (): void =>
        {
            if (pendingFrame !== null)
            {
                return;
            }
            pendingFrame = window.requestAnimationFrame((): void =>
            {
                pendingFrame = null;
                measure();
            });
        };
        measure();
        // Height changes must not run inside the observer's own notification cycle.
        const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(scheduleMeasure);
        observer?.observe(frame);
        observer?.observe(measuredScrollElement);
        if (frame.parentElement !== null)
        {
            observer?.observe(frame.parentElement);
        }
        if (headerRef.current !== null)
        {
            observer?.observe(headerRef.current);
        }
        window.addEventListener("resize", scheduleMeasure);
        window.visualViewport?.addEventListener("resize", scheduleMeasure);

        return (): void =>
        {
            observer?.disconnect();
            if (pendingFrame !== null)
            {
                window.cancelAnimationFrame(pendingFrame);
            }
            window.removeEventListener("resize", scheduleMeasure);
            window.visualViewport?.removeEventListener("resize", scheduleMeasure);
        };
    }, [ props.headerGroups.length, props.rowHeight, props.viewportHeight, token.marginLG, token.marginSM ]);

    const error = props.errorTitle !== undefined;
    const empty = props.rows.length === 0;
    const footerHeight = error ? 0 : (props.footerRowCount ?? 0) * 32;
    const emptyBodyHeight = Math.max(0, viewportHeight - headerHeight - footerHeight - scrollbarHeight);
    const rowOffset = props.headerGroups.length + (props.rowIndexOffset ?? 0);
    const rowCount = (props.totalRowCount ?? props.rows.length) + props.headerGroups.length + (props.footerRowCount ?? 0);
    const columnCount = Math.max(1, props.headerGroups.at(-1)?.headers.length ?? 0);

    return { frameRef, headerRef, scrollElementRef, scrollElement, headerHeight, viewportHeight, scrollbarHeight, attachScrollElement, error, empty, footerHeight, emptyBodyHeight, rowOffset, rowCount, columnCount };
}
