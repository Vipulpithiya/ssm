import { DoubleLeftOutlined, DoubleRightOutlined } from "@ant-design/icons";
import { Button } from "antd";
import "./Pagination.css";

export interface PaginationProps
{
    readonly currentPage: number;
    readonly totalPages: number;
    readonly onPageChange: (page: number) => void;
    readonly visibleNumbersCount?: number;
    readonly className?: string;
    readonly showBounds?: boolean;
}

function getVisiblePageNumbers(currentPage: number, totalPages: number, visibleCount: number): readonly number[]
{
    if (totalPages <= 0) return [];
    const count = Math.max(1, visibleCount);
    if (totalPages <= count) return Array.from({ length: totalPages }, (_, index) => index + 1);
    const half = Math.floor(count / 2);
    const start = Math.max(1, Math.min(currentPage - half, totalPages - count + 1));
    return Array.from({ length: count }, (_, index) => start + index);
}

/** Reusable pagination control featuring Previous, Next, and centered page numbers. */
export function Pagination({
    currentPage, totalPages, onPageChange, visibleNumbersCount = 3, className, showBounds = false,
}: PaginationProps): React.JSX.Element | null
{
    if (totalPages <= 0) return null;
    const containerClass = className ? "pagination " + className : "pagination";

    return (
        <nav aria-label="Pagination" className={containerClass}>
            {showBounds ? <Button size="small" aria-label="First page" title="First page" icon={<DoubleLeftOutlined />}
                disabled={currentPage <= 1} onClick={() => onPageChange(1)} /> : null}
            <Button size="small" disabled={currentPage <= 1} aria-label="Previous page"
                onClick={() => onPageChange(currentPage - 1)}>Previous</Button>
            {getVisiblePageNumbers(currentPage, totalPages, visibleNumbersCount).map((page) => (
                <Button key={page} size="small" className="pagination__page-button"
                    type={page === currentPage ? "primary" : "default"}
                    aria-current={page === currentPage ? "page" : undefined} aria-label={"Page " + page}
                    onClick={() => onPageChange(page)}>{page}</Button>
            ))}
            <Button size="small" disabled={currentPage >= totalPages} aria-label="Next page"
                onClick={() => onPageChange(currentPage + 1)}>Next</Button>
            {showBounds ? <Button size="small" aria-label="Last page" title="Last page" icon={<DoubleRightOutlined />}
                disabled={currentPage >= totalPages} onClick={() => onPageChange(totalPages)} /> : null}
        </nav>
    );
}
