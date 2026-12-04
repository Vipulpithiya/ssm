/** Identifies one selectable matrix column. */
export interface SelectionMatrixColumn
{
    readonly key: string;

    readonly label: string;
}

/** Identifies a row and the columns available for selection within it. */
export interface SelectionMatrixRow
{
    readonly key: string;

    readonly label: string;

    readonly availableColumns: ReadonlySet<string>;

    /** Prevents new checks while allowing a currently checked saved value to be removed. */
    readonly disabledColumns?: ReadonlySet<string>;

    readonly searchValues?: readonly string[];
}

/** Configures a controlled, independently scrolling checkbox matrix. */
export interface SelectionMatrixProps
{
    readonly ariaLabel: string;

    readonly rowLabel: string;

    readonly columns: readonly SelectionMatrixColumn[];

    readonly rows: readonly SelectionMatrixRow[];

    readonly disabled?: boolean;

    readonly search: string;

    readonly emptyText: string;

    readonly noMatchesText: string;

    readonly isChecked: (rowKey: string, columnKey: string) => boolean;

    readonly onChange: (rowKey: string, columnKey: string, checked: boolean) => void;
}
