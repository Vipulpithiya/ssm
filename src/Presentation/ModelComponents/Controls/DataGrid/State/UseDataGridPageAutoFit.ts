import { createContext, useCallback, useLayoutEffect, useRef, type RefObject } from "react";
import type { ColumnSizingState, Row, Table } from "@tanstack/react-table";
import type { DataGridFeatures } from "./DataGridFeatures.ts";
import type { DataGridProps } from "#platform/controls/DataGrid/DataGridProps.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridQuery } from "#platform/controls/DataGrid/Contracts/DataGridQuery.ts";
import type { DataGridPreferences } from "#platform/controls/DataGrid/Contracts/DataGridConfiguration.ts";
import { measureDataGridColumnWidth, measureDataGridTextWidth } from "#platform/controls/DataGrid/Columns/MeasureDataGridColumnWidth.ts";

interface PageAutoFitOptions<TRow extends DataGridRow = DataGridRow>
{
    readonly applySizes: (sizes: ColumnSizingState) => void;

    readonly containerRef: RefObject<HTMLDivElement | null>;

    readonly font: string;

    readonly headerFont: string;

    readonly preferences: DataGridPreferences;

    readonly props: DataGridProps<TRow>;

    readonly query: DataGridQuery;

    readonly searching: boolean;

    readonly server: boolean;

    readonly setPage: (pageNumber: number, pageSize: number) => void;

    readonly setPreferences: (preferences: DataGridPreferences) => void;

    readonly table: Table<DataGridFeatures<TRow>, TRow>;
}

interface PageAutoFitState<TRow extends DataGridRow = DataGridRow>
{
    force: boolean;

    metrics: string;

    pendingColumns: Set<string>;

    query: DataGridQuery;

    refreshing: boolean;

    refreshRows: readonly TRow[] | null;

    requested: boolean;

    revision: number | undefined;

    visible: Set<string>;
}

/** Keeps header actions separate from row/column compilation. */
export const DataGridPageAutoFitContext = createContext<((propertyName: string) => void) | null>(null);

function searchKey(query: DataGridQuery): string
{
    return JSON.stringify([ query.search.mode, query.search.globalQuery, Object.entries(query.search.columnQueries).toSorted(([ left ], [ right ]) => left.localeCompare(right)) ]);
}

function queryKey(query: DataGridQuery | undefined): string
{
    return query === undefined ? "" : JSON.stringify([ query.pageNumber, query.pageSize, query.grouping, query.sorting.map((sort) => [ sort.propertyName, sort.descending ]), searchKey(query) ]);
}

function fillViewportWidth(columns: readonly { readonly id: string; getSize: () => number }[], sizes: ColumnSizingState, container: HTMLDivElement | null, propertyName: string | undefined): void
{
    if (propertyName !== undefined)
    {
        return;
    }
    const viewportWidth = container?.querySelector<HTMLElement>('[data-grid-viewport="true"]')?.clientWidth ?? 0;
    const fitted = columns.filter((column) => sizes[column.id] !== undefined);
    if (fitted.length === 0)
    {
        return;
    }
    const usedWidth = columns.reduce((total, column) => total + (sizes[column.id] ?? column.getSize()), 0);
    const spareWidth = Math.max(0, viewportWidth - usedWidth);
    const extraPerColumn = Math.floor(spareWidth / fitted.length);
    let remainder = spareWidth % fitted.length;
    for (const column of fitted)
    {
        sizes[column.id] = (sizes[column.id] ?? 0) + extraPerColumn + (remainder > 0 ? 1 : 0);
        remainder = Math.max(0, remainder - 1);
    }
}

function canFitPage<TRow extends DataGridRow>(options: PageAutoFitOptions<TRow>): boolean
{
    if (options.props.loading === true || options.props.refreshing === true || options.searching || options.props.errorTitle !== undefined)
    {
        return false;
    }
    if (options.table.atoms.columnResizing.get().isResizingColumn !== false)
    {
        return false;
    }

    return !options.server || queryKey(options.props.rowsQuery) === queryKey(options.query);
}

function measurePageColumns<TRow extends DataGridRow>(options: PageAutoFitOptions<TRow>, page: readonly Row<DataGridFeatures<TRow>, TRow>[], propertyName: string | undefined, explicit: boolean): ColumnSizingState
{
    const visibleColumns = options.table.getVisibleLeafColumns();
    const columns = visibleColumns.filter((column) => (propertyName === undefined || column.id === propertyName) && (explicit || options.preferences.columnSizes[column.id] === undefined));
    const sizes: ColumnSizingState = {};
    const textWidths = new Map<string, number>();
    const measureText = (text: string): number =>
    {
        const cached = textWidths.get(text);
        if (cached !== undefined)
        {
            return cached;
        }
        const width = measureDataGridTextWidth(text, options.font);
        textWidths.set(text, width);

        return width;
    };
    for (const column of columns)
    {
        const metadata = column.columnDef.meta;
        if (metadata === undefined || metadata.column.kind === "action" || metadata.column.kind === "selection")
        {
            continue;
        }
        const values = page.map((row) => row.getIsGrouped() ? { [column.id]: row.getValue(column.id) } : row.original);
        const width = measureDataGridColumnWidth(metadata.column, values, { entirePage: true, measureText, ...(options.props.formatOptions === undefined ? {} : { formatOptions: options.props.formatOptions }) });
        const heading = measureDataGridColumnWidth(metadata.column, [], { font: options.headerFont });
        sizes[column.id] = Math.max(metadata.minimumWidth, heading, Math.min(400, width));
    }
    fillViewportWidth(visibleColumns, sizes, options.containerRef.current, propertyName);

    return sizes;
}

/** One page-fit request; search cancels pending work, and automatic sizes never become saved preferences. */
export function useDataGridPageAutoFit<TRow extends DataGridRow = DataGridRow>(options: PageAutoFitOptions<TRow>): { readonly fit: (propertyName?: string) => void; readonly refresh: (() => void) | undefined; readonly reset: () => void }
{
    const latest = useRef(options);
    const state = useRef<PageAutoFitState<TRow>>({
        query: options.query,
        metrics: "",
        revision: options.props.autoFitRevision,
        refreshing: options.props.refreshing === true,
        requested: true,
        force: false,
        refreshRows: null,
        visible: new Set<string>(),
        pendingColumns: new Set<string>(),
    });
    useLayoutEffect(() =>
    {
        latest.current = options;
    });
    const fit = useCallback((propertyName?: string, explicit = true): void =>
    {
        const current = latest.current;
        if (!canFitPage(current))
        {
            return;
        }
        const page = current.table.getRowModel().rows;
        if (page.length === 0)
        {
            return;
        }
        try
        {
            const sizes = measurePageColumns(current, page, propertyName, explicit);
            current.applySizes(sizes);
            if (explicit)
            {
                const manual = Object.fromEntries(Object.entries(current.preferences.columnSizes).filter(([ key ]) => sizes[key] === undefined));
                current.setPreferences({ ...current.preferences, columnSizes: manual });
            }
            if (propertyName === undefined)
            {
                state.current.requested = false;
                state.current.force = false;
                state.current.refreshRows = null;
                state.current.pendingColumns.clear();
            }
            else
            {
                state.current.pendingColumns.delete(propertyName);
            }
        }
        catch (error)
        {
            state.current.requested = false;
            state.current.force = false;
            state.current.pendingColumns.clear();
            current.props.onAutoFitError?.(error);
        }
    }, []);
    useLayoutEffect(() =>
    {
        const previous = state.current;
        const searchChanged = searchKey(previous.query) !== searchKey(options.query);
        const queryChanged = queryKey(previous.query) !== queryKey(options.query);
        const metrics = options.font + options.headerFont + options.preferences.density;
        const visible = new Set(options.table.getVisibleLeafColumns().map((column) => column.id));
        const revisionChanged = previous.revision !== options.props.autoFitRevision;
        const refreshed = previous.refreshing && options.props.refreshing !== true;
        if (searchChanged && !previous.force)
        {
            previous.requested = false;
            previous.refreshRows = null;
            previous.pendingColumns.clear();
        }
        else if (queryChanged || previous.metrics !== metrics || revisionChanged)
        {
            previous.requested = true;
        }
        previous.force = false;
        previous.query = options.query;
        previous.metrics = metrics;
        previous.revision = options.props.autoFitRevision;
        previous.refreshing = options.props.refreshing === true;
        const added = [ ...visible ].filter((key) => !previous.visible.has(key));
        for (const key of added)
        {
            previous.pendingColumns.add(key);
        }
        previous.visible = visible;
        const pageCount = Math.max(1, options.table.getPageCount());
        if (!options.server && options.props.loading !== true && !options.searching && options.query.pageNumber > pageCount)
        {
            previous.query = { ...options.query, pageNumber: pageCount };
            options.setPage(pageCount, options.query.pageSize);

            return;
        }
        if (previous.refreshRows !== null && previous.refreshRows === options.props.rows && !refreshed && !revisionChanged)
        {
            return;
        }
        if (previous.requested)
        {
            fit(undefined, false);
        }
        else if (!searchChanged)
        {
            for (const key of previous.pendingColumns)
            {
                fit(key, false);
            }
        }
    });
    useLayoutEffect(() =>
    {
        const container = options.containerRef.current;
        if (container === null || typeof ResizeObserver === "undefined")
        {
            return undefined;
        }
        let width = container.clientWidth;
        let resizeTimer: ReturnType<typeof setTimeout> | undefined;
        const observer = new ResizeObserver((entries): void =>
        {
            const nextWidth = entries[0]?.contentRect.width ?? width;
            if (nextWidth !== width)
            {
                width = nextWidth;
                clearTimeout(resizeTimer);
                resizeTimer = setTimeout((): void =>
                {
                    fit(undefined, false);
                }, 120);
            }
        });
        observer.observe(container);

        return (): void =>
        {
            observer.disconnect();
            clearTimeout(resizeTimer);
        };
    }, [ fit, options.containerRef ]);

    return {
        fit,
        refresh: options.props.onRefresh === undefined ? undefined : (): void =>
        {
            state.current.requested = true;
            state.current.refreshRows = latest.current.props.rows;
            latest.current.props.onRefresh?.();
        },
        reset: (): void =>
        {
            state.current.requested = true;
            state.current.force = true;
            state.current.refreshRows = null;
        },
    };
}
