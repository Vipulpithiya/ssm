import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { Subscribe } from "@tanstack/react-table";
import { theme } from "antd";
import { Fragment, useRef } from "react";
import { createDataGridColumnStyle } from "#platform/controls/DataGrid/Columns/DataGridColumnLayout.ts";
import { isDataGridInteractiveTarget } from "#platform/controls/DataGrid/Accessibility/DataGridKeyboard.ts";
import { clearDataGridCheckedRows, getDataGridRowSelectionEdges } from "#platform/controls/DataGrid/Selection/DataGridSelectionState.ts";
import { DataGridRenderedCell } from "#platform/controls/DataGrid/Cells/DataGridRenderedCell/DataGridRenderedCell.tsx";
import { VirtualGridGroupRow } from "#platform/controls/DataGrid/Virtualization/VirtualGridGroupRow/VirtualGridGroupRow.tsx";
import { useDataGridColumnWindow } from "#platform/controls/DataGrid/Virtualization/DataGridColumnWindowContext.ts";
import type { VirtualGridRowProps } from "./VirtualGridRowProps.ts";

interface TouchOrigin
{
    readonly columnId: string;

    readonly x: number;

    readonly y: number;
}

/** Renders one virtual semantic row with bounded cells and native touch scrolling. */
export function VirtualGridRow<TRow extends DataGridRow = DataGridRow>(props: VirtualGridRowProps<TRow>): React.JSX.Element
{
    const { token } = theme.useToken();
    const window = useDataGridColumnWindow();
    const touchOrigin = useRef<TouchOrigin | null>(null);
    if (props.row.getIsGrouped())
    {
        return <VirtualGridGroupRow {...props} />;
    }
    const cells = props.row.getVisibleCells();
    const contents = cells.map((cell, cellIndex) => window.ids !== null && !window.ids.has(cell.column.id) ? null : (
        <DataGridRenderedCell
            key={cell.id}
            cell={cell}
            collapseLabel={props.collapseLabel(props.row.original)}
            expandLabel={props.expandLabel(props.row.original)}
            showExpandControl={cellIndex === 0 || cell.getIsGrouped()}
        />
    ));

    return (
        <Subscribe source={props.row.table.atoms.rowSelection} selector={() => ({ rowSelected: props.row.getIsSelected(), previousSelected: props.previousRow?.getIsGrouped() !== true && props.previousRow?.getIsSelected() === true, nextSelected: props.nextRow?.getIsGrouped() !== true && props.nextRow?.getIsSelected() === true })}>
            {({ rowSelected, previousSelected, nextSelected }) => (
                <Subscribe source={props.row.table.atoms.cellSelection} selector={() => cells.flatMap((cell) =>
                {
                    const edges = cell.getSelectionEdges();

                    return [ cell.getIsSelected(), cell.getTabIndex(), edges.top, edges.right, edges.bottom, edges.left ];
                })}>
                    {() => (
                        <tr
                            aria-rowindex={props.virtualRow.index + props.rowIndexOffset + 1}
                            aria-selected={rowSelected}
                            data-index={props.virtualRow.index}
                            style={{
                                display: "flex",
                                height: props.rowHeight,
                                position: "absolute",
                                transform: `translateY(${(props.virtualRow.start - props.headerHeight).toString()}px)`,
                                width: "100%",
                            }}
                        >
                            {cells.map((cell, cellIndex) =>
                            {
                                if (window.ids !== null && !window.ids.has(cell.column.id))
                                {
                                    return null;
                                }
                                const gap = window.gaps.get(cell.column.id) ?? 0;
                                const columnStyle = createDataGridColumnStyle(cell.column, props.pinnedBackgroundColor, false);
                                const selected = cell.getIsSelected();
                                const highlighted = selected || rowSelected;
                                const edges = rowSelected ? getDataGridRowSelectionEdges(cellIndex, cells.length, previousSelected, nextSelected) : cell.getSelectionEdges();
                                const pinned = cell.column.getIsPinned();

                                return (
                                    <Fragment key={cell.id}>
                                        {gap > 0 ? <td aria-hidden="true" style={{ flex: `0 0 ${gap}px`, padding: 0 }} /> : null}
                                        <td
                                            key={cell.id}
                                            aria-colindex={cellIndex + 1}
                                            aria-selected={highlighted}
                                            data-grid-column-id={cell.column.id}
                                            data-grid-pinned={pinned === false ? undefined : pinned}
                                            data-grid-row-id={props.row.id}
                                            tabIndex={cell.getTabIndex()}
                                            style={{
                                                ...columnStyle,
                                                backgroundColor: highlighted ? props.selectedBackgroundColor : props.pinnedBackgroundColor,
                                                backgroundImage: !highlighted && props.stripedBackgroundColor !== undefined ? `linear-gradient(${props.stripedBackgroundColor}, ${props.stripedBackgroundColor})` : undefined,
                                                borderBlockEnd: props.nextRow === undefined ? undefined : `${token.lineWidth}px solid ${token.colorBorderSecondary}`,
                                                borderInlineEnd: cellIndex === cells.length - 1 ? undefined : `${token.lineWidth}px solid ${token.colorBorderSecondary}`,
                                                color: token.colorText,
                                                height: "100%",
                                                overflow: "hidden",
                                                paddingInline: token.paddingXS,
                                            }}
                                            onMouseDown={(event): void =>
                                            {
                                                if (event.button === 0 && cell.getCanSelect() && !isDataGridInteractiveTarget(event.target))
                                                {
                                                    event.preventDefault();
                                                    event.currentTarget.ownerDocument.getSelection()?.removeAllRanges();
                                                    clearDataGridCheckedRows(cell.table);
                                                    cell.getSelectionStartHandler(event.currentTarget.ownerDocument)(event);
                                                    event.currentTarget.focus({ preventScroll: true });
                                                }
                                            }}
                                            onMouseEnter={cell.getSelectionExtendHandler()}
                                            onPointerDown={(event): void =>
                                            {
                                                if (event.pointerType === "touch" && !isDataGridInteractiveTarget(event.target))
                                                {
                                                    touchOrigin.current = { columnId: cell.column.id, x: event.clientX, y: event.clientY };
                                                }
                                            }}
                                            onPointerCancel={(): void =>
                                            {
                                                touchOrigin.current = null;
                                            }}
                                            onPointerUp={(event): void =>
                                            {
                                                const origin = touchOrigin.current;
                                                touchOrigin.current = null;
                                                if (event.pointerType === "touch" && origin?.columnId === cell.column.id
                                                && Math.abs(event.clientX - origin.x) < 8 && Math.abs(event.clientY - origin.y) < 8
                                                && cell.getCanSelect() && !isDataGridInteractiveTarget(event.target))
                                                {
                                                    clearDataGridCheckedRows(cell.table);
                                                    cell.table.setFocusedCell(props.row.id, cell.column.id);
                                                    event.currentTarget.focus({ preventScroll: true });
                                                }
                                            }}
                                        >
                                            {highlighted ? <span aria-hidden="true" data-grid-selection-outline style={{ borderColor: token.colorPrimary, borderStyle: "solid", borderBlockStartWidth: edges.top ? 2 : 0, borderBlockEndWidth: edges.bottom ? 2 : 0, borderInlineStartWidth: edges.left ? 2 : 0, borderInlineEndWidth: edges.right ? 2 : 0, boxSizing: "border-box", inset: 0, pointerEvents: "none", position: "absolute", zIndex: 1 }} /> : null}
                                            {contents[cellIndex]}
                                        </td>
                                    </Fragment>
                                );
                            })}
                            {window.tail > 0 ? <td aria-hidden="true" style={{ flex: `0 0 ${window.tail}px`, padding: 0 }} /> : null}
                        </tr>
                    )}
                </Subscribe>
            )}
        </Subscribe>
    );
}
