import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { CloseOutlined, HolderOutlined, SortAscendingOutlined, SortDescendingOutlined, SwapOutlined } from "@ant-design/icons";
import { Button, theme } from "antd";
import { Tooltip } from "#platform/controls/Tooltip/Tooltip.tsx";
import { useDataGridDrag } from "#platform/controls/DataGrid/Drag/UseDataGridDrag.ts";
import type { DataGridGroupChipProps } from "./DataGridGroupChipProps.ts";

/** Shows grouping order, drag reordering and the same sort cycle as column headers. */
export function DataGridGroupChip<TRow extends DataGridRow = DataGridRow>(props: DataGridGroupChipProps<TRow>): React.JSX.Element
{
    const { ref, handleRef, enabled, dragging, dropTarget } = useDataGridDrag(props.column.propertyName, "group");
    const { token } = theme.useToken();
    const sortLabel = props.labels.sortLabel(props.column, props.sortDirection, props.sortIndex);

    return (
        <div ref={ref} style={{ display: "flex", alignItems: "center", border: `1px solid ${dropTarget ? token.colorPrimary : token.colorBorder}`, borderRadius: token.borderRadiusSM, paddingInline: token.paddingXXS, opacity: dragging ? 0.5 : 1 }}>
            {enabled ? <Button ref={handleRef} aria-label={props.labels.dragColumnLabel(props.column)} icon={<HolderOutlined aria-hidden="true" />} size="small" type="text" styles={{ root: { touchAction: "none", cursor: "grab" } }} /> : null}
            <span style={{ fontSize: token.fontSizeSM }}>{`${props.index + 1}. ${props.column.displayName}`}</span>
            {props.column.sortable ? <Tooltip title={sortLabel}><Button aria-label={sortLabel} aria-pressed={props.sortDirection !== false} icon={props.sortDirection === "asc" ? <SortAscendingOutlined aria-hidden="true" /> : props.sortDirection === "desc" ? <SortDescendingOutlined aria-hidden="true" /> : <SwapOutlined aria-hidden="true" />} size="small" type="text" styles={{ root: { color: props.sortDirection === false ? token.colorTextQuaternary : token.colorPrimary, fontSize: token.fontSizeSM } }} onClick={props.onSort} /></Tooltip> : null}
            <Button aria-label={props.labels.ungroupColumnLabel(props.column)} icon={<CloseOutlined aria-hidden="true" />} size="small" type="text" onClick={props.onRemove} />
        </div>
    );
}
