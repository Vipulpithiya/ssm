import type { Row, Table } from "@tanstack/react-table";
import { DataGridCellKinds, type CompiledDataGridColumn, type DataGridFormatOptions } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import { serializeDataGridCellRangesToTsv, serializeDataGridColumnToTsv, serializeDataGridRowsToJson, serializeDataGridRowsToTsv, writeDataGridClipboard } from "#platform/controls/DataGrid/Copy/DataGridClipboard.ts";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import { formatDataGridValue } from "#platform/controls/DataGrid/Formatting/DataGridValueFormatter.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridCopyAction } from "#platform/controls/DataGrid/Toolbar/DataGridToolbar/DataGridToolbarProps.ts";

/** Shares trusted formatting, current table state and the application clipboard/error ports. */
export interface DataGridCopyOptions<TRow extends DataGridRow = DataGridRow>
{
    readonly columns: readonly CompiledDataGridColumn[];

    /** Disables presentation and writes until the matching dataset is committed. */
    readonly disabled?: boolean | undefined;

    /** Checks the captured source generation again at the moment of a clipboard write. */
    readonly isCurrent?: (() => boolean) | undefined;

    readonly formatOptions?: DataGridFormatOptions | undefined;

    readonly onError?: ((error: unknown) => void) | undefined;

    readonly selectedRows: readonly TRow[];

    readonly table: Table<DataGridFeatures<TRow>, TRow>;

    readonly writer?: ((text: string) => Promise<void>) | undefined;
}

/** Configures the existing labelled toolbar copy actions. */
export interface CreateDataGridCopyActionsOptions<TRow extends DataGridRow = DataGridRow> extends DataGridCopyOptions<TRow>
{
    readonly copyFocusedColumnLabel: React.ReactNode;

    readonly copyFocusedRowLabel: React.ReactNode;

    readonly copySelectedCellsLabel: React.ReactNode;

    readonly copySelectedRowsJsonLabel: React.ReactNode;

    readonly copySelectedRowsLabel: React.ReactNode;
}

function copyColumns<TRow extends DataGridRow = DataGridRow>(options: DataGridCopyOptions<TRow>): readonly CompiledDataGridColumn[]
{
    const metadata = new Map(options.columns.map((column) => [ column.propertyName, column ]));
    const ordered = [ ...options.table.getStartVisibleLeafColumns(), ...options.table.getCenterVisibleLeafColumns(), ...options.table.getEndVisibleLeafColumns() ];
    const result: CompiledDataGridColumn[] = [];
    for (const tableColumn of ordered)
    {
        const column = metadata.get(tableColumn.id);
        if (column !== undefined && !column.hidden && column.kind !== DataGridCellKinds.Action && column.kind !== DataGridCellKinds.Selection)
        {
            result.push(column);
        }
    }

    return result;
}

function selectedCellsText<TRow extends DataGridRow = DataGridRow>(options: DataGridCopyOptions<TRow>, includeHeaders: boolean): string
{
    const columns = copyColumns(options);
    const selectedColumns = new Set<string>();
    const selectedRows = [];
    for (const row of options.table.getRowModel().rows)
    {
        if (row.getIsGrouped())
        {
            continue;
        }
        const cells = row.getAllCellsByColumnId();
        const selected = new Set<string>();
        for (const column of columns)
        {
            if (cells[column.propertyName]?.getIsSelected() === true)
            {
                selected.add(column.propertyName);
                selectedColumns.add(column.propertyName);
            }
        }
        if (selected.size > 0)
        {
            selectedRows.push({ row, selected });
        }
    }
    const includedColumns = columns.filter((column) => selectedColumns.has(column.propertyName));
    const matrix: string[][] = includeHeaders ? [ includedColumns.map((column) => column.displayName) ] : [];
    for (const { row, selected } of selectedRows)
    {
        matrix.push(includedColumns.map((column) => selected.has(column.propertyName) ? formatDataGridValue(column, row.original[column.propertyName], options.formatOptions) : ""));
    }

    return serializeDataGridCellRangesToTsv([ matrix ]);
}

function write<TRow extends DataGridRow = DataGridRow>(createText: () => string, options: DataGridCopyOptions<TRow>): void
{
    if (options.disabled === true || options.isCurrent?.() === false)
    {
        return;
    }
    let text: string;
    try
    {
        text = createText();
    }
    catch (error: unknown)
    {
        options.onError?.(error);

        return;
    }
    writeDataGridClipboard(text, options.writer).catch((error: unknown): void =>
    {
        options.onError?.(error);
    });
}

function pageColumnRecords<TRow extends DataGridRow>(table: Table<DataGridFeatures<TRow>, TRow>): readonly TRow[]
{
    const result: TRow[] = [];
    const seen = new Set<string>();
    const visit = (rows: readonly Row<DataGridFeatures<TRow>, TRow>[]): void =>
    {
        for (const row of rows)
        {
            if (seen.has(row.id))
            {
                continue;
            }
            seen.add(row.id);
            if (row.subRows.length === 0)
            {
                result.push(row.original);
            }
            else
            {
                visit(row.subRows);
            }
        }
    };
    visit(table.options.meta?.pageRows ?? table.getRowModel().flatRows);

    return result;
}

/** Copies the same formatted selected-cell matrix used by the context menu, without headers. */
export function copyDataGridSelectedCells<TRow extends DataGridRow = DataGridRow>(options: DataGridCopyOptions<TRow>): void
{
    write(() => selectedCellsText(options, false), options);
}

/** Creates one context menu with checkbox-row scope only when the clicked row is itself checked. */
export function createDataGridContextCopyActions<TRow extends DataGridRow = DataGridRow>(options: DataGridCopyOptions<TRow>, rowId: string): readonly DataGridCopyAction[]
{
    const row = options.table.getRowModel().rowsById[rowId];
    if (row === undefined || row.getIsGrouped())
    {
        return [];
    }
    const columns = copyColumns(options);
    const rows = row.getIsSelected() ? options.selectedRows : [ row.original ];
    const noCells = options.disabled === true || options.table.getSelectedCellCount() === 0 || columns.length === 0;
    const noRows = options.disabled === true || rows.length === 0 || columns.length === 0;

    return [
        { key: "cells", label: "Copy cells", disabled: noCells, onSelect: (): void =>
        {
            copyDataGridSelectedCells(options);
        } },
        { key: "cells-headers", label: "Copy cells with headers", disabled: noCells, onSelect: (): void =>
        {
            write(() => selectedCellsText(options, true), options);
        } },
        { key: "rows", label: "Copy rows", disabled: noRows, onSelect: (): void =>
        {
            write(() => serializeDataGridRowsToTsv(rows, columns, options.formatOptions, false), options);
        } },
        { key: "rows-headers", label: "Copy rows with headers", disabled: noRows, onSelect: (): void =>
        {
            write(() => serializeDataGridRowsToTsv(rows, columns, options.formatOptions), options);
        } },
        { key: "rows-json", label: "Copy rows as JSON", disabled: noRows, onSelect: (): void =>
        {
            write(() => serializeDataGridRowsToJson(rows, columns, options.formatOptions), options);
        } },
    ];
}

/** Creates live toolbar actions using visible pin-ordered fields and shared error handling. */
export function createDataGridCopyActions<TRow extends DataGridRow = DataGridRow>(options: CreateDataGridCopyActionsOptions<TRow>): readonly DataGridCopyAction[]
{
    const columns = copyColumns(options);
    const focusedCell = options.table.getFocusedCell();
    const focusedColumn = focusedCell === undefined ? undefined : columns.find((column) => column.propertyName === focusedCell.column.id);
    const focusedRow = focusedCell?.row.getIsGrouped() === false ? focusedCell.row.original : undefined;
    const selectedCellCount = options.table.getSelectedCellCount();

    return [
        {
            disabled: options.disabled === true || options.selectedRows.length === 0 || columns.length === 0,
            key: "selected-rows",
            label: options.copySelectedRowsLabel,
            onSelect: (): void =>
            {
                write(() => serializeDataGridRowsToTsv(options.selectedRows, columns, options.formatOptions), options);
            },
        },
        {
            disabled: options.disabled === true || selectedCellCount === 0 || columns.length === 0,
            key: "selected-cells",
            label: options.copySelectedCellsLabel,
            onSelect: (): void =>
            {
                copyDataGridSelectedCells(options);
            },
        },
        {
            disabled: options.disabled === true || focusedRow === undefined || columns.length === 0,
            key: "focused-row",
            label: options.copyFocusedRowLabel,
            onSelect: (): void =>
            {
                write(() => focusedRow === undefined ? "" : serializeDataGridRowsToTsv([ focusedRow ], columns, options.formatOptions), options);
            },
        },
        {
            disabled: options.disabled === true || focusedColumn === undefined,
            key: "focused-column",
            label: options.copyFocusedColumnLabel,
            onSelect: (): void =>
            {
                write(() => focusedColumn === undefined ? "" : serializeDataGridColumnToTsv(pageColumnRecords(options.table), focusedColumn, options.formatOptions), options);
            },
        },
        {
            disabled: options.disabled === true || options.selectedRows.length === 0 || columns.length === 0,
            key: "selected-rows-json",
            label: options.copySelectedRowsJsonLabel,
            onSelect: (): void =>
            {
                write(() => serializeDataGridRowsToJson(options.selectedRows, columns, options.formatOptions), options);
            },
        },
    ];
}
