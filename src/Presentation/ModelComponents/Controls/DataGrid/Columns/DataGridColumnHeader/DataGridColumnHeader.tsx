import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { ClearOutlined, ColumnWidthOutlined, GroupOutlined, MoreOutlined, PushpinOutlined, SortAscendingOutlined, SortDescendingOutlined, VerticalAlignBottomOutlined, VerticalAlignTopOutlined } from "@ant-design/icons";
import { Button, Dropdown, theme, type MenuProps } from "antd";
import { useContext } from "react";
import { DataGridPageAutoFitContext } from "#platform/controls/DataGrid/State/UseDataGridPageAutoFit.ts";
import { DefaultDataGridLabels } from "#platform/controls/DataGrid/Contracts/DataGridLabels.ts";
import { SearchBox } from "#platform/controls/SearchBox/SearchBox.tsx";
import { useDataGridDrag } from "#platform/controls/DataGrid/Drag/UseDataGridDrag.ts";
import { DataGridSortIndicator } from "./DataGridSortIndicator/DataGridSortIndicator.tsx";
import type { DataGridColumnHeaderProps } from "./DataGridColumnHeaderProps.ts";

/** Lets the header surface drag and sort while keeping menus, filters and resize controls independent. */
export function DataGridColumnHeader<TRow extends DataGridRow = DataGridRow>(props: DataGridColumnHeaderProps<TRow>): React.JSX.Element
{
    const labels = { ...DefaultDataGridLabels, ...props.labels };
    const { token } = theme.useToken();
    const fitPageColumn = useContext(DataGridPageAutoFitContext);
    const { ref: dragRef, handleRef: dragHandleRef, enabled: dragEnabled, dragging, dropTarget } = useDataGridDrag(props.column.propertyName, "header");
    const autoFit = (): void =>
    {
        if (fitPageColumn === null)
        {
            props.onAutoFit(`${token.fontSize}px ${token.fontFamily}`);
        }
        else
        {
            fitPageColumn(props.column.propertyName);
        }
    };
    const items: MenuProps["items"] = [
        ...(props.column.sortable ? [
            { key: "asc", icon: <SortAscendingOutlined aria-hidden="true" />, label: labels.sortAscendingLabel },
            { key: "desc", icon: <SortDescendingOutlined aria-hidden="true" />, label: labels.sortDescendingLabel },
            { key: "clear-sort", icon: <ClearOutlined aria-hidden="true" />, label: labels.clearSortLabel, disabled: props.sortDirection === false },
            { type: "divider" as const },
        ] : []),
        { key: "auto-fit", icon: <ColumnWidthOutlined aria-hidden="true" />, label: labels.autoFitColumnLabel(props.column) },
        ...(props.column.groupable ? [ { key: "group", icon: <GroupOutlined aria-hidden="true" />, label: props.groupLabel } ] : []),
        ...(props.onPin === undefined ? [] : [
            { type: "divider" as const },
            { key: "pin-start", icon: <VerticalAlignTopOutlined aria-hidden="true" />, label: labels.pinStartLabel, disabled: props.pinned === "start" },
            { key: "pin-end", icon: <VerticalAlignBottomOutlined aria-hidden="true" />, label: labels.pinEndLabel, disabled: props.pinned === "end" },
            { key: "unpin", icon: <PushpinOutlined aria-hidden="true" />, label: labels.pinNoneLabel, disabled: props.pinned === false },
        ]),
    ];
    const onMenuClick: NonNullable<MenuProps["onClick"]> = ({ key, domEvent }): void =>
    {
        domEvent.stopPropagation();
        switch (key)
        {
            case "asc": props.onSortDirection?.("asc"); break;
            case "desc": props.onSortDirection?.("desc"); break;
            case "clear-sort": props.onSortDirection?.(false); break;
            case "auto-fit": autoFit(); break;
            case "group": props.onGroup(); break;
            case "pin-start": props.onPin?.("start"); break;
            case "pin-end": props.onPin?.("end"); break;
            case "unpin": props.onPin?.(false); break;
            default: break;
        }
    };

    return (
        <div ref={dragRef} style={{ display: "flex", flexDirection: "column", width: "100%", minWidth: 0, opacity: dragging ? 0.5 : 1, outline: dropTarget ? `1px solid ${token.colorPrimary}` : undefined }}>
            <div style={{ display: "flex", alignItems: "center", minWidth: 0, paddingInlineEnd: 8 }}>
                <button
                    ref={dragHandleRef}
                    aria-label={props.column.sortable ? props.sortLabel : labels.dragColumnLabel(props.column)}
                    data-grid-header-drag={props.column.propertyName}
                    type="button"
                    style={{ display: "flex", flex: "1 1 0", alignItems: "center", justifyContent: "center", gap: 4, minHeight: 24, minWidth: 0, border: 0, padding: 0, background: "transparent", color: token.colorText, font: "inherit", fontWeight: token.fontWeightStrong, cursor: dragEnabled || props.column.sortable ? "pointer" : "default", touchAction: "none" }}
                    onClick={(event): void =>
                    {
                        event.stopPropagation();
                        if (!event.defaultPrevented && props.column.sortable && !dragging)
                        {
                            props.onSort(true);
                        }
                    }}
                >
                    <span style={{ flex: "1 1 0", minWidth: 0, textAlign: "center", whiteSpace: "normal", overflowWrap: "anywhere" }}>{props.column.displayName}</span>
                    <DataGridSortIndicator column={props.column} sortDirection={props.sortDirection} sortIndex={props.sortIndex} {...(props.sortCount === undefined ? {} : { sortCount: props.sortCount })} />
                </button>
                <Dropdown menu={{ items, onClick: onMenuClick }} trigger={[ "click" ]}>
                    <Button aria-label={labels.columnMenuLabel(props.column)} icon={<MoreOutlined aria-hidden="true" />} size="small" type="text" styles={{ root: { marginInlineStart: "auto", paddingInline: 0, width: 24, flex: "0 0 auto" } }} onClick={(event): void =>
                    {
                        event.stopPropagation();
                    }} />
                </Dropdown>
                <button
                    aria-label={props.resizeLabel}
                    type="button"
                    style={{ position: "absolute", insetInlineEnd: -1, top: 0, width: 8, height: "100%", padding: 0, margin: 0, border: 0, background: "transparent", cursor: "col-resize", touchAction: "none" }}
                    onClick={(event): void =>
                    {
                        event.stopPropagation();
                    }}
                    onDoubleClick={(event): void =>
                    {
                        event.preventDefault();
                        event.stopPropagation();
                        autoFit();
                    }}
                    onKeyDown={(event): void =>
                    {
                        if (event.key === "ArrowLeft" || event.key === "ArrowRight")
                        {
                            event.preventDefault();
                            event.stopPropagation();
                            props.onResizeBy(event.key === "ArrowLeft" ? -16 : 16);
                        }
                    }}
                    onMouseDown={(event): void =>
                    {
                        event.stopPropagation();
                        props.onResizeMouseDown(event);
                    }}
                    onTouchStart={(event): void =>
                    {
                        event.stopPropagation();
                        props.onResizeTouchStart(event);
                    }}
                />
            </div>
            {props.searchMode === "column" && props.column.searchable ? (
                <SearchBox
                    ariaLabel={props.searchLabel}
                    onChange={(query): void =>
                    {
                        props.onSearchChange(props.column.propertyName, query);
                    }}
                    onSearch={(query): void =>
                    {
                        props.onSearch(props.column.propertyName, query);
                    }}
                    searchDelayMilliseconds={props.searchDelayMilliseconds}
                    size="small"
                    value={props.query}
                />
            ) : null}
        </div>
    );
}
