import { BarsOutlined, CodeOutlined, CopyOutlined, SnippetsOutlined, TableOutlined } from "@ant-design/icons";
import { Subscribe, type CellSelectionState, type Row } from "@tanstack/react-table";
import { Dropdown } from "antd";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { copyDataGridSelectedCells, createDataGridContextCopyActions } from "#platform/controls/DataGrid/Copy/CreateDataGridCopyActions.ts";
import { DataGridCellKinds } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import { isDataGridInteractiveTarget } from "#platform/controls/DataGrid/Accessibility/DataGridKeyboard.ts";
import { clearDataGridCheckedRows } from "#platform/controls/DataGrid/Selection/DataGridSelectionState.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridContextMenuProps } from "./DataGridContextMenuProps.ts";
import { resolveOverlayContainer } from "#platform/shared/Overlays/ResolveOverlayContainer.ts";

interface CopyTarget<TRow extends DataGridRow = DataGridRow>
{
    readonly columnId: string;

    readonly element: HTMLElement;

    readonly row: Row<DataGridFeatures<TRow>, TRow>;
}

interface CopyMenuContext<TRow extends DataGridRow = DataGridRow> extends CopyTarget<TRow>
{
    readonly selection: CellSelectionState;

    readonly x: number;

    readonly y: number;
}

function resolveTarget<TRow extends DataGridRow = DataGridRow>(target: EventTarget | null, props: DataGridContextMenuProps<TRow>): CopyTarget<TRow> | null
{
    const container = props.containerRef.current;
    if (!(target instanceof Element) || container === null || !container.contains(target) || isDataGridInteractiveTarget(target))
    {
        return null;
    }
    let element = target.closest<HTMLElement>("td[data-grid-column-id][data-grid-row-id]");
    if (element === null && target.getAttribute("role") === "grid")
    {
        const focused = props.table.getFocusedCell();
        element = focused === undefined ? null : Array.from(container.querySelectorAll<HTMLElement>("td[data-grid-column-id][data-grid-row-id]")).find((cell) => cell.dataset["gridRowId"] === focused.row.id && cell.dataset["gridColumnId"] === focused.column.id) ?? null;
    }
    const rowId = element?.dataset["gridRowId"];
    const columnId = element?.dataset["gridColumnId"];
    if (element === null || rowId === undefined || columnId === undefined)
    {
        return null;
    }
    const row = props.table.getRowModel().rowsById[rowId];
    const column = props.columns.find((item) => item.propertyName === columnId);
    if (row === undefined || row.getIsGrouped() || column === undefined || column.hidden
        || column.kind === DataGridCellKinds.Action || column.kind === DataGridCellKinds.Selection)
    {
        return null;
    }

    return { element, row, columnId };
}

function copyActionIcon(key: string): ReactNode
{
    switch (key)
    {
        case "cells": return <CopyOutlined aria-hidden="true" />;
        case "cells-headers": return <SnippetsOutlined aria-hidden="true" />;
        case "rows": return <BarsOutlined aria-hidden="true" />;
        case "rows-headers": return <TableOutlined aria-hidden="true" />;
        case "rows-json": return <CodeOutlined aria-hidden="true" />;
        default: return null;
    }
}

/** Provides one grid-scoped copy menu, using existing cell/checkbox selection and native clipboard writes. */
export function DataGridContextMenu<TRow extends DataGridRow = DataGridRow>(props: DataGridContextMenuProps<TRow>): React.JSX.Element
{
    const [ context, setContext ] = useState<CopyMenuContext<TRow> | null>(null);
    const sourceElement = useRef<HTMLElement | null>(null);
    const focusMenu = useCallback((element: HTMLDivElement | null): void =>
    {
        queueMicrotask((): void =>
        {
            if (element?.isConnected === true)
            {
                element.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])')?.focus({ preventScroll: true });
            }
        });
    }, []);
    const close = useCallback((restoreFocus: boolean): void =>
    {
        setContext(null);
        if (restoreFocus && sourceElement.current?.isConnected === true)
        {
            sourceElement.current.focus({ preventScroll: true });
        }
    }, []);
    const renderPopup = useCallback((menu: ReactNode): ReactNode => <div ref={focusMenu}>{menu}</div>, [ focusMenu ]);
    useEffect(() =>
    {
        const container = props.containerRef.current;
        if (container === null)
        {
            return undefined;
        }
        const open = (target: CopyTarget<TRow>, x: number, y: number): void =>
        {
            const cell = target.row.getAllCellsByColumnId()[target.columnId];
            if (cell === undefined || !cell.getCanSelect())
            {
                return;
            }
            if (!cell.getIsSelected())
            {
                if (!target.row.getIsSelected())
                {
                    clearDataGridCheckedRows(props.table);
                }
                props.table.setFocusedCell(target.row.id, target.columnId);
            }
            sourceElement.current = target.element;
            target.element.focus({ preventScroll: true });
            const bounds = target.element.getBoundingClientRect();
            const anchorX = Number.isFinite(x) ? x : bounds.left;
            const anchorY = Number.isFinite(y) ? y : bounds.bottom;
            setContext({ ...target, selection: props.table.atoms.cellSelection.get(), x: Math.max(0, Math.min(anchorX, window.innerWidth - 1)), y: Math.max(0, Math.min(anchorY, window.innerHeight - 1)) });
        };
        const onContextMenu = (event: MouseEvent): void =>
        {
            if (props.disabled === true || props.isCurrent?.() === false)
            {
                close(false);

                return;
            }
            const target = resolveTarget(event.target, props);
            if (target === null)
            {
                close(false);

                return;
            }
            event.preventDefault();
            event.stopPropagation();
            open(target, event.clientX, event.clientY);
        };
        const onKeyDown = (event: KeyboardEvent): void =>
        {
            if (props.disabled === true || props.isCurrent?.() === false)
            {
                return;
            }
            const target = resolveTarget(event.target, props);
            if (target === null || event.defaultPrevented || event.altKey)
            {
                return;
            }
            if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10"))
            {
                event.preventDefault();
                event.stopPropagation();
                const rect = target.element.getBoundingClientRect();
                open(target, rect.left, rect.bottom);
            }
            else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "c" && props.table.getSelectedCellCount() > 0)
            {
                event.preventDefault();
                event.stopPropagation();
                copyDataGridSelectedCells(props);
            }
        };
        container.addEventListener("contextmenu", onContextMenu);
        container.addEventListener("keydown", onKeyDown);

        return (): void =>
        {
            container.removeEventListener("contextmenu", onContextMenu);
            container.removeEventListener("keydown", onKeyDown);
        };
    }, [ close, props ]);

    return (
        <Subscribe source={props.table.atoms.cellSelection} selector={(selection) => context?.selection === selection}>
            {(selectionMatches) =>
            {
                const active = props.disabled !== true && context !== null && selectionMatches && props.table.getRowModel().rowsById[context.row.id] === context.row;
                const actions = active ? createDataGridContextCopyActions(props, context.row.id) : [];

                return (
                    <Dropdown
                        autoAdjustOverflow
                        destroyOnHidden
                        getPopupContainer={resolveOverlayContainer}
                        menu={{
                            items: actions.flatMap((action, index) => [
                                { key: action.key, icon: copyActionIcon(action.key), label: action.label, disabled: action.disabled },
                                ...(index === 1 ? [ { type: "divider" as const } ] : []),
                            ]),
                            onClick: ({ key }): void =>
                            {
                                if (context !== null && context.selection === props.table.atoms.cellSelection.get() && props.table.getRowModel().rowsById[context.row.id] === context.row)
                                {
                                    const action = actions.find((item) => item.key === key);
                                    if (action !== undefined && !action.disabled)
                                    {
                                        action.onSelect();
                                    }
                                }
                                close(true);
                            },
                            onKeyDown: (event): void =>
                            {
                                if (event.key === "Escape")
                                {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    close(true);
                                }
                            },
                        }}
                        onOpenChange={(open): void =>
                        {
                            if (!open)
                            {
                                close(false);
                            }
                        }}
                        open={active}
                        placement="bottomLeft"
                        popupRender={renderPopup}
                        trigger={[]}
                    >
                        <span aria-hidden="true" data-grid-copy-anchor="true" style={{ height: 1, left: context?.x ?? 0, pointerEvents: "none", position: "fixed", top: context?.y ?? 0, width: 1 }} />
                    </Dropdown>
                );
            }}
        </Subscribe>
    );
}
