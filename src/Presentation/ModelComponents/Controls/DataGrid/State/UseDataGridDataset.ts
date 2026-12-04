import { constructRow, createCoreRowModel, useTable, type Row, type RowModel, type Table, type TableOptions } from "@tanstack/react-table";
import { useEffect, useMemo, useRef, useState } from "react";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { useBrowserReady } from "#platform/shared/Async/UseBrowserReady.ts";
import { processBrowserBatchesAsync } from "#platform/shared/Async/ProcessBrowserBatches.ts";
import type { DataGridFeatures } from "./DataGridFeatures.ts";

interface DatasetPage<TRow extends DataGridRow>
{
    readonly table: Table<DataGridFeatures<TRow>, TRow>;

    readonly options: TableOptions<DataGridFeatures<TRow>, TRow>;

    readonly rows: readonly Row<DataGridFeatures<TRow>, TRow>[];

    readonly groupRows: readonly Row<DataGridFeatures<TRow>, TRow>[];

    readonly eligibleIds: ReadonlySet<string>;

    readonly rowCount: number;
}

function selectDatasetState(): null
{
    return null;
}

function sameDataRecords<TRow extends DataGridRow>(previous: Pick<TableOptions<DataGridFeatures<TRow>, TRow>, "data" | "getRowId" | "getSubRows"> | null, next: TableOptions<DataGridFeatures<TRow>, TRow>): boolean
{
    return previous !== null && previous.data === next.data && previous.getRowId === next.getRowId && previous.getSubRows === next.getSubRows;
}

function sameColumnVisibility(previous: Readonly<Record<string, boolean>> = {}, next: Readonly<Record<string, boolean>> = {}): boolean
{
    const ids = Object.keys(previous);

    return ids.length === Object.keys(next).length && ids.every((id) => previous[id] === next[id]);
}

function sameProcessingScope<TRow extends DataGridRow>(previous: TableOptions<DataGridFeatures<TRow>, TRow>, next: TableOptions<DataGridFeatures<TRow>, TRow>): boolean
{
    const before = previous.state ?? {};
    const after = next.state ?? {};

    return previous.columns === next.columns
        && previous.getRowId === next.getRowId
        && previous.getSubRows === next.getSubRows
        && previous.enableRowSelection === next.enableRowSelection
        && before.grouping === after.grouping
        && before.sorting === after.sorting
        && before.expanded === after.expanded
        && before.columnOrder === after.columnOrder
        && before.columnPinning === after.columnPinning
        && sameColumnVisibility(before.columnVisibility, after.columnVisibility);
}

function samePresentationScope<TRow extends DataGridRow>(previous: TableOptions<DataGridFeatures<TRow>, TRow>, next: TableOptions<DataGridFeatures<TRow>, TRow>): boolean
{
    if (!sameProcessingScope(previous, next) || previous.data.length !== next.data.length)
    {
        return false;
    }
    if (previous.data === next.data)
    {
        return true;
    }
    if (next.getSubRows !== undefined || next.getRowId === undefined)
    {
        return false;
    }
    for (let index = 0; index < next.data.length; index += 1)
    {
        const before = previous.data[index];
        const after = next.data[index];
        if (before === undefined || after === undefined || next.getRowId(before, index) !== next.getRowId(after, index))
        {
            return false;
        }
    }

    return true;
}

function eligibleLeaf<TRow extends DataGridRow>(row: Row<DataGridFeatures<TRow>, TRow>, canSelect: TableOptions<DataGridFeatures<TRow>, TRow>["enableRowSelection"]): boolean
{
    return row.subRows.length === 0 && (typeof canSelect === "function" ? canSelect(row) : canSelect !== false);
}

function createDatasetPage<TRow extends DataGridRow>(options: TableOptions<DataGridFeatures<TRow>, TRow>, server: boolean, table: Table<DataGridFeatures<TRow>, TRow>, eligibleIds: ReadonlySet<string>): DatasetPage<TRow>
{
    const processed = table.getPrePaginatedRowModel();

    return { table, options, rows: processed.rows, groupRows: table.getGroupedRowModel().flatRows, eligibleIds, rowCount: server ? options.rowCount ?? options.data.length : processed.rows.length };
}

/** Caches native complete-data processing for bounded page projection. */
export function useDataGridDataset<TRow extends DataGridRow>(options: TableOptions<DataGridFeatures<TRow>, TRow>, server: boolean): { readonly page: DatasetPage<TRow> | null; readonly pending: boolean; readonly table: Table<DataGridFeatures<TRow>, TRow> }
{
    const browser = useBrowserReady() && typeof MessageChannel !== "undefined";
    const model = useRef<RowModel<DataGridFeatures<TRow>, TRow>>({ rows: [], flatRows: [], rowsById: Object.fromEntries<Row<DataGridFeatures<TRow>, TRow>>([]) });
    const owner = useRef<Table<DataGridFeatures<TRow>, TRow> | null>(null);
    const preparing = useRef(false);
    const coreInputs = useRef<Pick<typeof options, "columns" | "data" | "getRowId" | "getSubRows"> | null>(null);
    const eligibility = useRef<{ readonly rows: readonly Row<DataGridFeatures<TRow>, TRow>[]; readonly canSelect: typeof options.enableRowSelection; readonly ids: ReadonlySet<string> } | null>(null);
    const features = useMemo(() => ({
        ...options.features,
        coreRowModel: (source: Table<DataGridFeatures<TRow>, TRow>): (() => RowModel<DataGridFeatures<TRow>, TRow>) =>
        {
            owner.current = source;
            const synchronous = createCoreRowModel<DataGridFeatures<TRow>, TRow>()(source);

            return (): RowModel<DataGridFeatures<TRow>, TRow> => coreInputs.current === null && !preparing.current ? synchronous() : model.current;
        },
    }), [ options.features ]);
    const [ committedOptions, setCommittedOptions ] = useState(options);
    const activeOptions = browser ? committedOptions : options;
    const tableOptions = useMemo(() => ({ ...activeOptions, features }), [ activeOptions, features ]);
    const table = useTable(tableOptions, selectDatasetState);
    const [ failure, setFailure ] = useState<{ readonly options: typeof options; readonly error: unknown } | null>(null);
    const synchronousPage = useMemo((): DatasetPage<TRow> | null =>
    {
        if (browser)
        {
            return null;
        }
        const processed = table.getPrePaginatedRowModel();
        const ids = new Set<string>();
        for (const row of processed.flatRows)
        {
            if (eligibleLeaf(row, options.enableRowSelection))
            {
                ids.add(row.id);
            }
        }

        return createDatasetPage(options, server, table, ids);
    }, [ browser, options, server, table ]);
    const synchronousSeed = useRef(synchronousPage);
    const [ page, setPage ] = useState<DatasetPage<TRow> | null>(synchronousPage);
    const publishedOptions = useRef<typeof options | null>(null);
    useEffect(() =>
    {
        if (!browser || publishedOptions.current === options)
        {
            return undefined;
        }
        const controller = new AbortController();
        const prepare = async (): Promise<void> =>
        {
            const synchronousModel = coreInputs.current === null && synchronousSeed.current?.options === options ? table.getCoreRowModel() : null;
            preparing.current = true;
            table.getCoreRowModel();
            const rowOwner = owner.current;
            if (rowOwner === null)
            {
                throw new Error("The grid dataset processor is unavailable.");
            }
            if (synchronousModel !== null)
            {
                model.current = synchronousModel;
                coreInputs.current = options;
                synchronousSeed.current = null;
            }
            const previous = coreInputs.current;
            const dataChanged = previous !== null && !sameDataRecords(previous, options);
            if (!sameDataRecords(previous, options) || previous?.columns !== options.columns)
            {
                const next: RowModel<DataGridFeatures<TRow>, TRow> = { rows: [], flatRows: [], rowsById: Object.fromEntries<Row<DataGridFeatures<TRow>, TRow>>([]) };
                const append = (records: readonly TRow[], target: Row<DataGridFeatures<TRow>, TRow>[], start: number, end: number, parent?: Row<DataGridFeatures<TRow>, TRow>): void =>
                {
                    for (let index = start; index < end; index += 1)
                    {
                        const record = records[index];
                        if (record === undefined)
                        {
                            continue;
                        }
                        const row = constructRow(rowOwner, options.getRowId?.(record, index, parent) ?? table.getRowId(record, index, parent), record, index, parent === undefined ? 0 : parent.depth + 1, [], parent?.id);
                        target.push(row);
                        next.flatRows.push(row);
                        Object.defineProperty(next.rowsById, row.id, { value: row, enumerable: true, configurable: true, writable: true });
                        const children = options.getSubRows?.(record, index);
                        if (children !== undefined)
                        {
                            row.originalSubRows = children;
                            // ponytail: one nested subtree can exceed the batch budget; use server paging for exceptionally deep datasets.
                            append(children, row.subRows, 0, children.length, row);
                        }
                    }
                };
                await processBrowserBatchesAsync(options.data.length, (start, end): void =>
                {
                    append(options.data, next.rows, start, end);
                }, controller.signal);
                controller.signal.throwIfAborted();
                model.current = next;
                coreInputs.current = options;
            }
            let eligible = eligibility.current;
            if (eligible?.rows !== model.current.flatRows || eligible.canSelect !== options.enableRowSelection)
            {
                const ids = new Set<string>();
                await processBrowserBatchesAsync(model.current.flatRows.length, (start, end): void =>
                {
                    for (let index = start; index < end; index += 1)
                    {
                        const row = model.current.flatRows[index];
                        if (row !== undefined && eligibleLeaf(row, options.enableRowSelection))
                        {
                            ids.add(row.id);
                        }
                    }
                }, controller.signal);
                eligible = { rows: model.current.flatRows, canSelect: options.enableRowSelection, ids };
                eligibility.current = eligible;
            }
            if (!controller.signal.aborted)
            {
                table.setOptions(() => ({ ...options, features }));
                if (dataChanged)
                {
                    table.resetCellSelection(true);
                }
                const nextPage = createDatasetPage(options, server, rowOwner, eligible.ids);
                table.getRowsInDisplayOrder();
                setCommittedOptions(options);
                publishedOptions.current = options;
                setPage(nextPage);
            }
        };
        prepare().catch((error: unknown): void =>
        {
            if (!controller.signal.aborted)
            {
                setFailure({ options, error });
            }
        });

        return (): void =>
        {
            controller.abort();
        };
    }, [ browser, features, options, server, table ]);
    if (failure?.options === options)
    {
        throw failure.error;
    }

    const unchangedSource = page !== null && sameDataRecords(page.options, options) && page.options.columns === options.columns;
    const readyPage = synchronousPage ?? (page !== null && (unchangedSource || samePresentationScope(page.options, options)) ? page : null);

    return { page: readyPage, pending: browser && readyPage?.options !== options, table: readyPage?.table ?? table };
}
