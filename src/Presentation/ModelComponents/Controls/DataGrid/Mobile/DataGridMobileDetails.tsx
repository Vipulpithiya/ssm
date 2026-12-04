import { theme } from "antd";
import { Modal } from "#platform/controls/Modal/Modal.tsx";
import { renderDataGridCell } from "#platform/controls/DataGrid/Columns/RenderDataGridCell.tsx";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { isDataGridMobileDataColumn } from "./DataGridMobileColumns.ts";
import type { DataGridMobileDetailsProps } from "./DataGridMobileDetailsProps.ts";

/** Shows every displayable field of the selected compact record. */
export function DataGridMobileDetails<TRow extends DataGridRow>(props: DataGridMobileDetailsProps<TRow>): React.JSX.Element
{
    const { token } = theme.useToken();
    const detailCells = props.row?.getAllCells().filter((cell) => cell.column.columnDef.meta !== undefined && isDataGridMobileDataColumn(cell.column.columnDef.meta.column)) ?? [];

    return (
        <Modal open={props.open} title="Row details" footer={null} width="min(640px, calc(100vw - 24px))" styles={{ body: { maxHeight: "70dvh", overflowY: "auto", padding: token.paddingLG }, close: { insetInlineEnd: token.padding, top: token.paddingSM }, container: { background: token.colorBgContainer, padding: 0 }, header: { background: "transparent", borderBottom: `${token.lineWidth}px ${token.lineType} ${token.colorBorderSecondary}`, marginBottom: 0, paddingBlock: token.padding, paddingInlineStart: token.paddingLG, paddingInlineEnd: token.paddingLG + token.controlHeight }, title: { color: token.colorTextHeading } }} onClose={props.onClose}>
            <dl style={{ display: "grid", margin: 0 }}>
                {detailCells.map((cell, index) => <div key={cell.id} style={{ borderTop: index === 0 ? undefined : `${token.lineWidth}px solid ${token.colorBorderSecondary}`, columnGap: token.marginXS, display: "grid", gridTemplateColumns: "minmax(0, 2fr) minmax(0, 3fr)", paddingBlock: token.paddingXS }}><dt style={{ color: token.colorTextSecondary, display: "flex", gap: token.marginXXS, justifyContent: "space-between", minWidth: 0 }}><span style={{ overflowWrap: "anywhere" }}>{cell.column.columnDef.meta?.column.displayName}</span><span>{":"}</span></dt><dd style={{ margin: 0, minWidth: 0, overflowWrap: "anywhere" }}>{renderDataGridCell({ ...cell.getContext(), wrap: true })}</dd></div>)}
            </dl>
        </Modal>
    );
}
