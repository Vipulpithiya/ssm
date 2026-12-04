import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { aggregateMasterRows } from "#platform/controls/DataGrid/Grouping/AggregateMasterRows.ts";
import { theme } from "antd";
import { Fragment, useMemo } from "react";
import { createDataGridColumnStyle } from "#platform/controls/DataGrid/Columns/DataGridColumnLayout.ts";
import { formatDataGridAggregate } from "#platform/controls/DataGrid/Formatting/DataGridValueFormatter.ts";
import { useDataGridColumnWindow } from "#platform/controls/DataGrid/Virtualization/DataGridColumnWindowContext.ts";
import type { DataGridAggregateFooterProps } from "./DataGridAggregateFooterProps.ts";

/** Keeps the complete-data footer fixed and displays search aggregates above it. */
export function DataGridAggregateFooter<TRow extends DataGridRow = DataGridRow>(props: DataGridAggregateFooterProps<TRow>): React.JSX.Element | null
{
    const { token } = theme.useToken();
    const window = useDataGridColumnWindow();
    const aggregateColumns = useMemo(() => props.columns.filter((column) => column.aggregate), [ props.columns ]);
    const allValues = useMemo(() => new Map(aggregateColumns.map((column) => [
        column.propertyName,
        props.aggregateValues !== undefined && Object.hasOwn(props.aggregateValues, column.propertyName)
            ? props.aggregateValues[column.propertyName]
            : aggregateMasterRows(column, props.aggregateRows ?? []),
    ])), [ aggregateColumns, props.aggregateRows, props.aggregateValues ]);
    const searchValues = useMemo(() => props.searchAggregateRows === undefined ? undefined : new Map(aggregateColumns.map((column) => [
        column.propertyName,
        aggregateMasterRows(column, props.searchAggregateRows ?? []),
    ])), [ aggregateColumns, props.searchAggregateRows ]);
    if (aggregateColumns.length === 0)
    {
        return null;
    }
    const summaries = [
        ...(searchValues === undefined ? [] : [ { key: "search", label: props.searchLabel ?? "Search results", values: searchValues } ]),
        { key: "all", label: props.label, values: allValues },
    ];

    return (
        <tfoot data-grid-footer="true" style={{ backgroundColor: props.pinnedBackgroundColor, bottom: 0, display: "grid", position: "sticky", zIndex: 3 }}>
            {summaries.map((summary) => (
                <tr key={summary.key} aria-label={typeof summary.label === "string" ? summary.label : undefined} data-grid-aggregate-scope={summary.key} style={{ display: "flex", minHeight: 32, width: "100%" }}>
                    {props.tableColumns.map((tableColumn, columnIndex) =>
                    {
                        if (window.ids !== null && !window.ids.has(tableColumn.id))
                        {
                            return null;
                        }
                        const gap = window.gaps.get(tableColumn.id) ?? 0;
                        const column = tableColumn.columnDef.meta?.column;
                        const content = column?.aggregate === true ? formatDataGridAggregate(column, summary.values.get(tableColumn.id), props.formatOptions) : null;

                        return (
                            <Fragment key={tableColumn.id}>
                                {gap > 0 ? <td aria-hidden="true" style={{ flex: `0 0 ${gap}px`, padding: 0 }} /> : null}
                                <td
                                    key={tableColumn.id}
                                    aria-colindex={columnIndex + 1}
                                    data-grid-column-id={tableColumn.id}
                                    style={{
                                        ...createDataGridColumnStyle(tableColumn, props.pinnedBackgroundColor, true),
                                        backgroundImage: `linear-gradient(${token.colorFillAlter}, ${token.colorFillAlter})`,
                                        borderBlockStart: `${token.lineWidth}px solid ${token.colorBorderSecondary}`,
                                        borderInlineEnd: columnIndex === props.tableColumns.length - 1 ? undefined : `${token.lineWidth}px solid ${token.colorBorderSecondary}`,
                                        fontWeight: token.fontWeightStrong,
                                        overflow: "hidden",
                                        paddingBlock: token.paddingXXS,
                                        paddingInline: token.paddingXS,
                                    }}
                                >
                                    <span style={{ minWidth: 0, overflow: "hidden", textAlign: column?.alignment, textOverflow: "ellipsis", whiteSpace: "nowrap", width: "100%" }}>
                                        {content}
                                    </span>
                                </td>
                            </Fragment>
                        );
                    })}
                    {window.tail > 0 ? <td aria-hidden="true" style={{ flex: `0 0 ${window.tail}px`, padding: 0 }} /> : null}
                </tr>
            ))}
        </tfoot>
    );
}
