import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { CaretDownOutlined, CaretRightOutlined } from "@ant-design/icons";
import { Button, Flex } from "antd";
import { flexRender } from "@tanstack/react-table";
import type { DataGridRenderedCellProps } from "./DataGridRenderedCellProps.ts";

/** Renders one row-model-aware cell without application business logic. */
export function DataGridRenderedCell<TRow extends DataGridRow = DataGridRow>(props: DataGridRenderedCellProps<TRow>): React.JSX.Element | null
{
    if (props.cell.row.getIsGrouped() && props.cell.getIsPlaceholder())
    {
        return null;
    }
    const row = props.cell.row;
    const content = props.cell.getIsAggregated()
        ? flexRender(props.cell.column.columnDef.aggregatedCell ?? props.cell.column.columnDef.cell, props.cell.getContext())
        : flexRender(props.cell.column.columnDef.cell, props.cell.getContext());
    if (!props.showExpandControl || !row.getCanExpand())
    {
        return <>{content}</>;
    }

    return (
        <Flex align="center">
            <Button
                aria-expanded={row.getIsExpanded()}
                aria-label={row.getIsExpanded() ? props.collapseLabel : props.expandLabel}
                icon={row.getIsExpanded() ? <CaretDownOutlined /> : <CaretRightOutlined />}
                size="small"
                type="text"
                onClick={(): void =>
                {
                    row.toggleExpanded();
                }}
            />
            {content}
        </Flex>
    );
}
