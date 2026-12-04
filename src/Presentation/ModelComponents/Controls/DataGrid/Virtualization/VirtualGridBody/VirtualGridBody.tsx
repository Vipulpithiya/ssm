import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { useCallback, useLayoutEffect, useMemo, useRef, useSyncExternalStore, type SyntheticEvent } from "react";
import type { DataGridCellFocusHandler } from "#platform/controls/DataGrid/Accessibility/DataGridKeyboard.ts";
import { VirtualGridRow } from "#platform/controls/DataGrid/Virtualization/VirtualGridRow/VirtualGridRow.tsx";
import type { VirtualGridBodyProps } from "./VirtualGridBodyProps.ts";
import { useDataGridColumnWindow } from "#platform/controls/DataGrid/Virtualization/DataGridColumnWindowContext.ts";
import { VirtualGridStore } from "./VirtualGridStore.ts";

interface FocusTarget
{
    readonly columnId: string;

    readonly rowId: string;
}

function findCell(container: HTMLDivElement, target: FocusTarget): HTMLElement | undefined
{
    const cell = Array.from(container.querySelectorAll<HTMLElement>("td[data-grid-column-id]")).find((item) => item.dataset["gridRowId"] === target.rowId && item.dataset["gridColumnId"] === target.columnId);

    return cell ?? Array.from(container.querySelectorAll<HTMLElement>("td[data-grid-group-cell]")).find((item) => item.dataset["gridRowId"] === target.rowId);
}

function revealCellHorizontally(container: HTMLDivElement, cell: HTMLElement): void
{
    if (cell.dataset["gridPinned"] !== undefined || cell.dataset["gridGroupCell"] !== undefined)
    {
        return;
    }
    const viewport = container.getBoundingClientRect();
    const bounds = cell.getBoundingClientRect();
    const headers = Array.from(container.querySelectorAll<HTMLElement>("th[data-grid-pinned]"));
    const startWidth = headers.filter((header) => header.dataset["gridPinned"] === "start").reduce((width, header) => width + header.getBoundingClientRect().width, 0);
    const endWidth = headers.filter((header) => header.dataset["gridPinned"] === "end").reduce((width, header) => width + header.getBoundingClientRect().width, 0);
    const rtl = getComputedStyle(container).direction === "rtl";
    const left = viewport.left + (rtl ? endWidth : startWidth);
    const right = viewport.right - (rtl ? startWidth : endWidth);
    if (bounds.left < left)
    {
        container.scrollLeft += bounds.left - left;
    }
    else if (bounds.right > right)
    {
        container.scrollLeft += bounds.right - right;
    }
}

/** Renders viewport rows and mounts keyboard destinations before moving DOM focus. */
export function VirtualGridBody<TRow extends DataGridRow = DataGridRow>(props: VirtualGridBodyProps<TRow>): React.JSX.Element
{
    const { focusCellRef, headerHeight, overscan, rowHeight, rows, scrollElementRef, viewportHeight } = props;
    const table = props.columns?.[0]?.table ?? rows[0]?.table;
    const columns = useDataGridColumnWindow();
    const pendingFocus = useRef<FocusTarget | null>(null);
    const focusFrame = useRef<number | null>(null);
    const rowIndexes = useMemo(() => new Map(rows.map((row, index) => [ row.id, index ])), [ rows ]);
    const getItemKey = useCallback((index: number): React.Key => rows[index]?.id ?? index, [ rows ]);
    const store = useMemo(() => new VirtualGridStore({ count: rows.length, getItemKey, rowHeight, headerHeight, viewportHeight, overscan, scrollElementRef }), [ rows.length, getItemKey, rowHeight, headerHeight, viewportHeight, overscan, scrollElementRef ]);
    const { items, totalSize, viewportWidth } = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
    useLayoutEffect((): void =>
    {
        store.reconcile();
    });
    const focusPendingCell = useCallback((): void =>
    {
        const target = pendingFocus.current;
        const container = scrollElementRef.current;
        if (target === null || container === null)
        {
            return;
        }
        const focused = table?.getFocusedCell();
        if (focused?.row.id !== target.rowId || focused.column.id !== target.columnId)
        {
            pendingFocus.current = null;

            return;
        }
        const cell = findCell(container, target);
        if (cell !== undefined)
        {
            pendingFocus.current = null;
            cell.focus({ preventScroll: true });
            revealCellHorizontally(container, cell);
        }
    }, [ scrollElementRef, table ]);
    useLayoutEffect(() =>
    {
        const focusCell: DataGridCellFocusHandler = (rowId, columnId): void =>
        {
            const index = rowIndexes.get(rowId);
            if (index === undefined)
            {
                return;
            }
            pendingFocus.current = { rowId, columnId };
            store.scrollToIndex(index);
            columns.reveal(columnId);
            focusPendingCell();
            if (focusFrame.current !== null)
            {
                cancelAnimationFrame(focusFrame.current);
            }
            focusFrame.current = requestAnimationFrame(focusPendingCell);
        };
        focusCellRef.current = focusCell;

        return (): void =>
        {
            if (focusCellRef.current === focusCell)
            {
                focusCellRef.current = null;
            }
            if (focusFrame.current !== null)
            {
                cancelAnimationFrame(focusFrame.current);
            }
        };
    }, [ columns, focusCellRef, focusPendingCell, rowIndexes, store ]);
    useLayoutEffect(focusPendingCell);
    const guardPreparation = useCallback((event: SyntheticEvent): void =>
    {
        if (props.preparing === true)
        {
            event.preventDefault();
            event.stopPropagation();
        }
    }, [ props.preparing ]);

    return (
        <tbody data-grid-body="true" onClickCapture={guardPreparation} onContextMenuCapture={guardPreparation} onKeyDownCapture={guardPreparation} onMouseDownCapture={guardPreparation} onMouseOverCapture={guardPreparation} onPointerDownCapture={guardPreparation} onPointerUpCapture={guardPreparation} style={{ display: "grid", height: totalSize, position: "relative" }}>
            {items.map((virtualRow) =>
            {
                const row = rows[virtualRow.index];

                return row === undefined
                    ? null
                    : (
                        <VirtualGridRow
                            key={row.id}
                            collapseLabel={props.collapseLabel}
                            expandLabel={props.expandLabel}
                            headerHeight={headerHeight}
                            pinnedBackgroundColor={props.pinnedBackgroundColor}
                            row={row}
                            previousRow={rows[virtualRow.index - 1]}
                            nextRow={rows[virtualRow.index + 1]}
                            rowHeight={rowHeight}
                            rowIndexOffset={props.rowIndexOffset}
                            selectedBackgroundColor={props.selectedBackgroundColor}
                            stripedBackgroundColor={virtualRow.index % 2 === 1 ? props.stripedBackgroundColor : undefined}
                            virtualRow={virtualRow}
                            viewportWidth={viewportWidth}
                        />
                    );
            })}
        </tbody>
    );
}
