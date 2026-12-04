import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { SortAscendingOutlined, SortDescendingOutlined, SwapOutlined } from "@ant-design/icons";
import { theme } from "antd";
import type { DataGridSortIndicatorProps } from "./DataGridSortIndicatorProps.ts";

/** Shows the column sort direction and multi-sort priority without owning drag behavior. */
export function DataGridSortIndicator<TRow extends DataGridRow = DataGridRow>(props: DataGridSortIndicatorProps<TRow>): React.JSX.Element | null
{
    const { token } = theme.useToken();
    if (!props.column.sortable)
    {
        return null;
    }

    return (
        <span aria-hidden="true" style={{ display: "inline-flex", alignItems: "center", gap: 3, color: props.sortDirection === false ? token.colorTextQuaternary : token.colorPrimary, flexShrink: 0, fontSize: token.fontSizeSM }}>
            {props.sortDirection === "asc" ? <SortAscendingOutlined /> : props.sortDirection === "desc" ? <SortDescendingOutlined /> : <SwapOutlined />}
            {props.sortDirection !== false && (props.sortCount ?? 0) > 1 ? <span data-grid-sort-order={props.sortIndex + 1} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 16, height: 16, borderRadius: token.borderRadiusLG, backgroundColor: token.colorPrimary, color: token.colorTextLightSolid, fontWeight: token.fontWeightStrong, lineHeight: 1 }}>{props.sortIndex + 1}</span> : null}
        </span>
    );
}
