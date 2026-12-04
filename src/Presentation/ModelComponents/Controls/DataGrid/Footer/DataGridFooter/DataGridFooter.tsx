import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { Flex, Typography, theme } from "antd";
import { DataGridPagination } from "#platform/controls/DataGrid/Pagination/DataGridPagination/DataGridPagination.tsx";
import { DataGridSelectionStatus } from "#platform/controls/DataGrid/Accessibility/DataGridSelectionStatus/DataGridSelectionStatus.tsx";
import type { DataGridFooterProps } from "./DataGridFooterProps.ts";

/** Keeps counts and pagination readable without widening the page on small screens. */
export function DataGridFooter<TRow extends DataGridRow = DataGridRow>(props: DataGridFooterProps<TRow>): React.JSX.Element
{
    const { token } = theme.useToken();

    return (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: token.marginSM, padding: token.paddingSM, borderTop: `${token.lineWidth}px solid ${token.colorBorderSecondary}`, minWidth: 0 }}>
            <Flex gap={2} vertical>
                <Typography.Text aria-live="polite" type="secondary">{props.labels.rowCountLabel(props.visibleRowCount, props.sourceRowCount)}</Typography.Text>
                <DataGridSelectionStatus cellLabel={props.labels.selectedCellsLabel} rowLabel={props.labels.selectedRowsLabel} selectedRowCount={props.selectedRowCount} table={props.table} />
            </Flex>
            {props.totalRowCount === 0 ? null : <DataGridPagination currentPage={props.query.pageNumber} label={props.labels.paginationLabel} onChange={props.onPageChange} pageSize={props.query.pageSize} pageSizeOptions={props.pageSizeOptions} totalRowCount={props.totalRowCount} />}
        </div>
    );
}
