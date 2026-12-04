import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { CaretDownOutlined, CaretRightOutlined } from "@ant-design/icons";
import { Button, theme } from "antd";
import { useMemo } from "react";
import { formatDataGridAggregate, formatDataGridValue } from "#platform/controls/DataGrid/Formatting/DataGridValueFormatter.ts";
import type { VirtualGridGroupRowProps } from "./VirtualGridGroupRowProps.ts";

function getGroupLabel<TRow extends DataGridRow = DataGridRow>(row: VirtualGridGroupRowProps<TRow>["row"]): { readonly displayValue: string; readonly label: string; }
{
    const groupingColumn = row.table.getAllColumns().find((column) => column.id === row.groupingColumnId);
    const metadata = groupingColumn?.columnDef.meta;
    const rawValue: unknown = row.groupingColumnId === undefined ? undefined : row.getGroupingValue(row.groupingColumnId);
    const value = metadata === undefined
        ? typeof rawValue === "string" || typeof rawValue === "number" || typeof rawValue === "boolean" ? String(rawValue) : ""
        : formatDataGridValue(metadata.column, rawValue, metadata.options.formatOptions);
    const label = metadata?.column.displayName ?? row.groupingColumnId ?? "Group";
    const displayValue = value.length === 0 ? "(empty)" : value;

    return { label, displayValue };
}

/** Renders group identity, descendant count and aggregates without record actions or selection. */
export function VirtualGridGroupRow<TRow extends DataGridRow = DataGridRow>(props: VirtualGridGroupRowProps<TRow>): React.JSX.Element
{
    const { row } = props;
    const { token } = theme.useToken();
    const { label, displayValue } = getGroupLabel(row);
    const leafRows = useMemo(() => row.getLeafRows().filter((item) => !item.getIsGrouped()), [ row ]);
    const count = leafRows.length;
    const depthColors = [ token.colorPrimary, token.colorSuccess, token.colorWarning, token.colorError, token.colorInfo ];
    const accent = depthColors[row.depth % depthColors.length] ?? token.colorPrimary;
    const title = `${label}: ${displayValue}`;
    const expanded = row.getIsExpanded();
    const canExpand = row.getCanExpand();
    const toggleLabel = `${expanded ? props.collapseLabel(row.original) : props.expandLabel(row.original)} ${title}`;
    const columnCount = Math.max(1, row.getVisibleCells().length);
    const aggregates = row.table.getAllColumns().filter((column) => column.columnDef.meta?.column.aggregate === true);

    return (
        <tr
            aria-rowindex={props.virtualRow.index + props.rowIndexOffset + 1}
            data-grid-group-depth={row.depth}
            data-grid-group-id={row.id}
            data-index={props.virtualRow.index}
            style={{ display: "flex", height: props.rowHeight, position: "absolute", transform: `translateY(${(props.virtualRow.start - props.headerHeight).toString()}px)`, width: "100%" }}
        >
            <td
                aria-colindex={1}
                colSpan={columnCount}
                data-grid-group-cell="true"
                data-grid-row-id={row.id}
                tabIndex={-1}
                style={{ alignItems: "center", backgroundColor: props.pinnedBackgroundColor, backgroundImage: `linear-gradient(${token.colorFillAlter}, ${token.colorFillAlter})`, borderBlockEnd: props.nextRow === undefined ? undefined : `${token.lineWidth}px solid ${token.colorBorderSecondary}`, borderInlineStart: `3px solid ${accent}`, boxSizing: "border-box", color: token.colorText, display: "flex", flex: "0 0 auto", gap: token.marginXS, insetInlineStart: 0, minWidth: 0, overflow: "hidden", paddingInlineEnd: token.paddingXS, paddingInlineStart: token.paddingXS + row.depth * token.marginSM, position: "sticky", width: props.viewportWidth !== undefined && props.viewportWidth > 0 ? props.viewportWidth : "100%", zIndex: 1 }}
            >
                <Button aria-expanded={expanded} aria-label={toggleLabel} disabled={!canExpand} icon={expanded ? <CaretDownOutlined aria-hidden="true" /> : <CaretRightOutlined aria-hidden="true" />} size="small" type="text" onClick={(event): void =>
                {
                    event.stopPropagation();
                    row.toggleExpanded();
                }} />
                <span title={title} style={{ fontWeight: token.fontWeightStrong, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    <span style={{ color: token.colorTextSecondary, fontWeight: token.fontWeightStrong }}>{`${label}: `}</span>{displayValue}
                </span>
                <span data-grid-group-count={count} style={{ color: token.colorTextSecondary, flexShrink: 0, fontSize: token.fontSizeSM }}>{`(${count.toLocaleString()})`}</span>
                {aggregates.length === 0 ? null : (
                    <span style={{ display: "flex", gap: token.marginSM, marginInlineStart: "auto", minWidth: 0, overflow: "hidden", whiteSpace: "nowrap" }}>
                        {aggregates.map((column) =>
                        {
                            const aggregate = column.columnDef.meta;
                            if (aggregate === undefined)
                            {
                                return null;
                            }
                            const sum: unknown = column.getIsGrouped() ? column.getAggregationValue({ rows: leafRows }) : row.getValue<unknown>(column.id);
                            const text = `${aggregate.column.displayName}: ${formatDataGridAggregate(aggregate.column, sum, aggregate.options.formatOptions)}`;

                            return <span key={column.id} data-grid-group-aggregate={column.id} title={text} style={{ fontWeight: token.fontWeightStrong, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{text}</span>;
                        })}
                    </span>
                )}
            </td>
        </tr>
    );
}
