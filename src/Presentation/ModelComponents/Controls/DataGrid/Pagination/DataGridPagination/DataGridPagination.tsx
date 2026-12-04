import { Grid, Pagination } from "antd";
import type { DataGridPaginationProps } from "./DataGridPaginationProps.ts";

function normalizePageSizeOptions(options: readonly number[], currentPageSize: number): number[]
{
    const result = new Set<number>();
    for (const value of [ ...options, currentPageSize ])
    {
        if (Number.isFinite(value) && value > 0)
        {
            result.add(Math.trunc(value));
        }
    }

    return [ ...result ].toSorted((left, right) => left - right);
}

/** Renders accessible Ant Design pagination for client or server data. */
export function DataGridPagination(props: DataGridPaginationProps): React.JSX.Element
{
    const pageSizeOptions = normalizePageSizeOptions(props.pageSizeOptions, props.pageSize);
    const screens = Grid.useBreakpoint();

    return (
        <nav aria-label={props.label} style={{ maxWidth: "100%" }}>
            <Pagination
                current={props.currentPage}
                onChange={(page, pageSize) => props.onChange(pageSize === props.pageSize ? page : 1, pageSize)}
                pageSize={props.pageSize}
                pageSizeOptions={pageSizeOptions}
                responsive
                simple={screens.sm !== true}
                size="small"
                showSizeChanger={pageSizeOptions.length > 1}
                total={props.totalRowCount}
            />
        </nav>
    );
}
