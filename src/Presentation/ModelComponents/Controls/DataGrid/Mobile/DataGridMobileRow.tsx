import { CaretDownOutlined, CaretRightOutlined, InfoCircleOutlined } from "@ant-design/icons";
import { theme, Typography } from "antd";
import { Subscribe, type Cell } from "@tanstack/react-table";
import { Button } from "#platform/controls/Button/Button.tsx";
import { renderDataGridCell } from "#platform/controls/DataGrid/Columns/RenderDataGridCell.tsx";
import type { DataGridMobileRowProps } from "./DataGridMobileRowProps.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { formatDataGridValue } from "#platform/controls/DataGrid/Formatting/DataGridValueFormatter.ts";
import { DataGridSelectionCell } from "#platform/controls/DataGrid/Selection/DataGridSelectionCell/DataGridSelectionCell.tsx";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import { selectDataGridMobileColumns } from "./DataGridMobileColumns.ts";


function renderMobileCell<TRow extends DataGridRow>(cell: Cell<DataGridFeatures<TRow>, TRow> | undefined): React.ReactNode
{
    return cell === undefined ? null : renderDataGridCell({ ...cell.getContext(), wrap: true });
}

/** Presents one existing row with its original selection and guarded action controls. */
export function DataGridMobileRow<TRow extends DataGridRow>(props: DataGridMobileRowProps<TRow>): React.JSX.Element
{
    const { token } = theme.useToken();
    const { row, labels } = props;
    const cells = row.getVisibleCells();
    const byColumn = new Map(cells.map((cell) => [ cell.column.id, cell ]));
    const columns = cells.flatMap((cell) => cell.column.columnDef.meta === undefined ? [] : [ cell.column.columnDef.meta.column ]);
    const { heading, summary } = selectDataGridMobileColumns(columns);
    const actionCell = cells.find((cell) => cell.column.columnDef.meta?.column.kind === "action");
    const selection = cells.some((cell) => cell.column.columnDef.meta?.column.kind === "selection");
    const expanded = row.getIsExpanded();
    const expandControl = row.getCanExpand() ? <Button ariaLabel={expanded ? labels.collapseRowLabel(row.original) : labels.expandRowLabel(row.original)} aria-expanded={expanded} icon={expanded ? <CaretDownOutlined /> : <CaretRightOutlined />} size="small" variant="text" onClick={(): void =>
    {
        row.toggleExpanded();
    }} /> : null;
    if (row.getIsGrouped())
    {
        const grouped = row.getAllCells().find((cell) => cell.getIsGrouped());
        const metadata = grouped?.column.columnDef.meta;
        const groupValue = metadata === undefined ? "" : formatDataGridValue(metadata.column, grouped?.getValue(), metadata.options.formatOptions);
        const aggregates = cells.filter((cell) => cell.getIsAggregated() && cell.column.columnDef.meta?.column.aggregate === true);

        return <div style={{ background: token.colorFillAlter, borderRadius: token.borderRadius, padding: token.paddingXS, paddingInlineStart: token.paddingXS + row.depth * token.marginSM }}><div style={{ alignItems: "center", display: "flex", gap: token.marginXS }}>{expandControl}<strong style={{ overflowWrap: "anywhere" }}>{metadata?.column.displayName}{": "}{groupValue}{` (${row.getLeafRows().length})`}</strong></div>{aggregates.length === 0 ? null : <dl style={{ display: "grid", gap: token.marginXS, margin: token.marginXS }}>{aggregates.map((cell) => <div key={cell.id} style={{ display: "flex", gap: token.marginSM, justifyContent: "space-between" }}><dt>{cell.column.columnDef.meta?.column.displayName}</dt><dd style={{ margin: 0 }}>{renderMobileCell(cell)}</dd></div>)}</dl>}</div>;
    }

    const previewColumns = heading === undefined ? summary : [ heading, ...summary ];

    return (
        <Subscribe source={row.table.atoms.rowSelection} selector={() => row.getIsSelected()}>
            {(selected) => (
                <article aria-label={`Record ${row.index + 1}`} style={{ background: selected ? token.colorPrimaryBg : token.colorBgContainer, border: `${token.lineWidth}px solid ${token.colorBorderSecondary}`, borderRadius: token.borderRadius, marginInlineStart: row.depth * token.marginXS, padding: token.paddingXS }}>
                    <div style={{ borderBottom: `${token.lineWidth}px solid ${token.colorBorderSecondary}`, marginBottom: token.marginXS, overflowX: "auto", paddingBottom: token.paddingXS }}>
                        <fieldset aria-label="Row actions" style={{ border: 0, margin: 0, padding: 0, alignItems: "center", display: "flex", gap: token.marginXS, minWidth: "max-content", width: "fit-content" }}>
                            {selection ? <DataGridSelectionCell label={labels.selectRowLabel(row.original)} row={row} /> : null}
                            {expandControl}
                            {renderMobileCell(actionCell)}
                            <Button ariaLabel="View row details" icon={<InfoCircleOutlined />} size="small" variant="text" onClick={(): void =>
                            {
                                props.onDetails(row.id);
                            }} />
                        </fieldset>
                    </div>
                    <dl style={{ display: "grid", gap: token.marginXXS, margin: 0 }}>
                        {previewColumns.map((column) => <div key={column.propertyName} style={{ display: "grid", columnGap: token.marginXS, gridTemplateColumns: "minmax(0, 2fr) minmax(0, 3fr)" }}><dt style={{ color: token.colorTextSecondary, display: "flex", gap: token.marginXXS, justifyContent: "space-between", minWidth: 0 }}><span style={{ overflowWrap: "anywhere" }}>{column.displayName}</span><span>{":"}</span></dt><dd style={{ fontWeight: column === heading ? token.fontWeightStrong : undefined, margin: 0, minWidth: 0, overflowWrap: "anywhere" }}><Typography.Paragraph ellipsis={{ rows: 2 }} styles={{ root: { margin: 0 } }}>{renderMobileCell(byColumn.get(column.propertyName))}</Typography.Paragraph></dd></div>)}
                    </dl>
                </article>
            )}
        </Subscribe>
    );
}
