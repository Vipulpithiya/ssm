import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { Fragment } from "react";
import { useDataGridColumnWindow } from "#platform/controls/DataGrid/Virtualization/DataGridColumnWindowContext.ts";
import { theme } from "antd";
import { flexRender } from "@tanstack/react-table";
import { createDataGridColumnStyle } from "#platform/controls/DataGrid/Columns/DataGridColumnLayout.ts";
import type { DataGridHeaderProps } from "./DataGridHeaderProps.ts";

/** Renders sticky column headers and their accessible sort positions. */
export function DataGridHeader<TRow extends DataGridRow = DataGridRow>({ headerRef, headerGroups, rowHeight, pinnedBackgroundColor, sorting }: DataGridHeaderProps<TRow>): React.JSX.Element
{
    const { token } = theme.useToken();
    const window = useDataGridColumnWindow();

    return (
        <thead ref={headerRef} style={{ backgroundColor: pinnedBackgroundColor, display: "grid", position: "sticky", top: 0, zIndex: 3 }}>
            {headerGroups.map((headerGroup, groupIndex) => (
                <tr key={headerGroup.id} aria-rowindex={groupIndex + 1} style={{ display: "flex", minHeight: rowHeight, width: "100%" }}>
                    {headerGroup.headers.map((header, columnIndex) =>
                    {
                        if (window.ids !== null && !window.ids.has(header.column.id))
                        {
                            return null;
                        }
                        const gap = window.gaps.get(header.column.id) ?? 0;
                        const sort = sorting?.find((item) => item.id === header.column.id);
                        const direction = sorting === undefined ? header.column.getIsSorted() : sort === undefined ? false : sort.desc ? "desc" : "asc";
                        const pinned = header.column.getIsPinned();

                        return (
                            <Fragment key={header.id}>
                                {gap > 0 ? <th aria-hidden="true" aria-label="Offscreen columns" style={{ flex: `0 0 ${gap}px`, padding: 0 }} /> : null}
                                <th
                                    key={header.id}
                                    aria-colindex={columnIndex + 1}
                                    aria-sort={direction === "asc" ? "ascending" : direction === "desc" ? "descending" : undefined}
                                    data-grid-column-id={header.column.id}
                                    data-grid-pinned={pinned === false ? undefined : pinned}
                                    scope="col"
                                    style={{
                                        ...createDataGridColumnStyle(header.column, pinnedBackgroundColor, true),
                                        backgroundImage: `linear-gradient(${token.colorFillAlter}, ${token.colorFillAlter})`,
                                        borderBlockEnd: `${token.lineWidth}px solid ${token.colorBorderSecondary}`,
                                        borderInlineEnd: columnIndex === headerGroup.headers.length - 1 ? undefined : `${token.lineWidth}px solid ${token.colorBorderSecondary}`,
                                        fontWeight: token.fontWeightStrong,
                                        justifyContent: "center",
                                        textAlign: "center",
                                        paddingBlock: token.paddingXXS,
                                        paddingInline: token.paddingXS,
                                    }}
                                >
                                    {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                                </th>
                            </Fragment>
                        );
                    })}
                    {window.tail > 0 ? <th aria-hidden="true" aria-label="Offscreen columns" style={{ flex: `0 0 ${window.tail}px`, padding: 0 }} /> : null}
                </tr>
            ))}
        </thead>
    );
}
