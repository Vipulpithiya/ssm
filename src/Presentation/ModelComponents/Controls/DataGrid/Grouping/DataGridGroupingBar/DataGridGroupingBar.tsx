import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { theme } from "antd";
import { DefaultDataGridLabels } from "#platform/controls/DataGrid/Contracts/DataGridLabels.ts";
import { useDataGridDrag } from "#platform/controls/DataGrid/Drag/UseDataGridDrag.ts";
import { DataGridGroupChip } from "./DataGridGroupChip.tsx";
import type { DataGridGroupingBarProps } from "./DataGridGroupingBarProps.ts";

/** Renders an ordered grouping drop zone without owning query or server grouping rules. */
export function DataGridGroupingBar<TRow extends DataGridRow = DataGridRow>(props: DataGridGroupingBarProps<TRow>): React.JSX.Element
{
    const labels = { ...DefaultDataGridLabels, ...props.labels };
    const { token } = theme.useToken();
    const { ref, dropTarget } = useDataGridDrag("", "group-zone");
    const columns = props.columns.filter((column) => column.groupable && !column.hidden);
    const columnsByName = new Map(columns.map((column) => [ column.propertyName, column ]));
    const grouping = props.grouping.filter((id) => columnsByName.has(id));

    return (
        <section ref={ref} aria-label={labels.groupingLabel} style={{ display: "flex", alignItems: "center", gap: token.marginXS, flexWrap: "wrap", border: `1px dashed ${token.colorPrimary}`, backgroundColor: dropTarget ? token.colorPrimaryBg : token.colorBgContainer, borderRadius: token.borderRadiusSM, paddingBlock: token.paddingXXS, paddingInline: token.paddingXS, minHeight: token.controlHeightSM, minWidth: 0 }}>
            {grouping.length === 0 ? <span style={{ color: token.colorTextSecondary, fontSize: token.fontSizeSM }}>{labels.groupingEmptyLabel}</span> : null}
            {grouping.map((id, index): React.ReactNode =>
            {
                const column = columnsByName.get(id);
                const sortIndex = props.sorting.findIndex((item) => item.propertyName === id);
                const sort = props.sorting[sortIndex];

                return column === undefined ? null : <DataGridGroupChip key={id} column={column} index={index} sortIndex={sortIndex} sortDirection={sort === undefined ? false : sort.descending ? "desc" : "asc"} labels={labels} onRemove={(): void =>
                {
                    props.onGroupingChange(grouping.filter((item) => item !== id));
                }} onSort={(): void =>
                {
                    props.onSort(id);
                }} />;
            })}
        </section>
    );
}
