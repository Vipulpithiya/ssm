/** Configures standard one-based grid pagination. */
export interface DataGridPaginationProps
{
    /** Current one-based page number. */
    readonly currentPage: number;

    /** Accessible navigation label. */
    readonly label: string;

    /** Receives a one-based page and validated page size. */
    readonly onChange: (pageNumber: number, pageSize: number) => void;

    /** Current number of rows per page. */
    readonly pageSize: number;

    /** Application-approved page sizes. */
    readonly pageSizeOptions: readonly number[];

    /** Total rows after active server or client filtering. */
    readonly totalRowCount: number;
}
