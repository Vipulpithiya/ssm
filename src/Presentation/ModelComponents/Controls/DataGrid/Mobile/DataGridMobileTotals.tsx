import { useMemo } from "react";
import { theme } from "antd";
import type { DataGridMobileTotalsProps } from "./DataGridMobileTotalsProps.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { formatDataGridAggregate } from "#platform/controls/DataGrid/Formatting/DataGridValueFormatter.ts";
import { aggregateMasterRows } from "#platform/controls/DataGrid/Grouping/AggregateMasterRows.ts";
import { isDataGridMobileDataColumn } from "./DataGridMobileColumns.ts";

/** Keeps query, loaded-page and filtered totals distinguishable in the compact presentation. */
export function DataGridMobileTotals<TRow extends DataGridRow>(view: DataGridMobileTotalsProps<TRow>): React.JSX.Element | null
{
    const { token } = theme.useToken();
    const columns = useMemo(() => view.input.columns.filter((column) => isDataGridMobileDataColumn(column) && column.aggregate && view.preferences.columnVisibility[column.propertyName] !== false), [ view.input.columns, view.preferences.columnVisibility ]);
    const values = useMemo(() => columns.map((column) => ({
        column,
        total: view.input.aggregateValues !== undefined && Object.hasOwn(view.input.aggregateValues, column.propertyName) ? view.input.aggregateValues[column.propertyName] : aggregateMasterRows(column, view.aggregateRows),
        search: view.searchAggregateRows === undefined ? undefined : aggregateMasterRows(column, view.searchAggregateRows),
    })), [ columns, view.input.aggregateValues, view.aggregateRows, view.searchAggregateRows ]);
    if (columns.length === 0)
    {
        return null;
    }
    const totalLabel = view.configuration.processingMode === "server" ? view.input.aggregateValues === undefined ? "Loaded page totals" : "Query totals" : view.labels.aggregateLabel;
    const sections = [ ...(view.searchAggregateRows === undefined ? [] : [ { key: "search", label: view.labels.searchAggregateLabel } ]), { key: "total", label: totalLabel } ];

    return <div style={{ background: token.colorFillAlter, borderTop: `${token.lineWidth}px solid ${token.colorBorderSecondary}`, padding: token.paddingSM }}>
        {sections.map((section) => <section key={section.key}><strong>{section.label}</strong><dl style={{ display: "grid", gap: token.marginXS, margin: `${token.marginXS}px 0` }}>{values.map(({ column, total, search }) => <div key={column.propertyName} style={{ display: "flex", gap: token.marginSM, justifyContent: "space-between", overflowWrap: "anywhere" }}><dt>{column.displayName}</dt><dd style={{ margin: 0 }}>{formatDataGridAggregate(column, section.key === "search" ? search : total, view.input.formatOptions)}</dd></div>)}</dl></section>)}
    </div>;
}
