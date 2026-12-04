import { useMemo } from "react";
import { dataGridColumns, integerRecordKey } from "@/Domain/DataGrid/DataGridColumns";
import type { DataGridColumn, DataGridCommand, DataGridConfiguration, DataGridRow } from "@/Domain/DataGrid/DataGridModel";
import { DataGrid } from "#platform/controls/DataGrid/DataGrid.tsx";
import { compileMasterColumns, DataGridSelectionColumn } from "#platform/controls/DataGrid/Columns/CompileMasterColumns.ts";
import type { DataGridCellRendererContext } from "#platform/controls/DataGrid/Contracts/DataGridCellRenderer.ts";
import type { MasterColumn, MasterFormat } from "#platform/shared/Data/MasterData.ts";
import { DataGridCell } from "./DataGridCells";
import { downloadDataGridCsv } from "./DataGridCsv";

const pageSizes = [ 10, 25, 50, 100 ] as const;

interface Props {
    readonly configuration: DataGridConfiguration;
    readonly rows: readonly DataGridRow[];
    readonly refreshing: boolean;
    readonly onCommand: (command: DataGridCommand) => void;
    readonly onRefresh: () => void;
}

function columnFormat(column: DataGridColumn): MasterFormat
{
    switch (column.kind)
    {
        case "boolean": case "checkbox": return "BOOLEAN";
        case "date": return column.prefix === "DM" ? "MONTH" : "DATETIME";
        case "number": return "NUMBER";
        case "image": return "IMAGE";
        case "link": return "LINK";
        default: return "TEXT";
    }
}

function columnDefinition(column: DataGridColumn, pinned: boolean): MasterColumn
{
    return {
        ...(column.command ? { Action_Key: column.field } : { Format_Key: columnFormat(column) }),
        Aggregate: column.total ? "SUM" : "NONE",
        Alignment: column.align === "Left" ? "LEFT" : column.align === "Right" ? "RIGHT" : "CENTER",
        Column_Name: column.heading,
        Column_Pin: pinned ? "LEFT" : "NONE",
        Decimal_Places: column.decimals ?? undefined,
        Field_Name: column.field,
        Is_Key: column.command === "edit",
        Is_Row_Version: false,
        Is_Visible: true,
        Use_Grouping: false,
    };
}

/** Adapts configured SQL aliases to the local Platform grid. */
export function PlatformDataGridTable({ configuration, rows, refreshing, onCommand, onRefresh }: Props): React.JSX.Element
{
    const aliases = useMemo(() => dataGridColumns(rows, configuration.columns).filter((column) => column.kind !== "hidden"),
        [ rows, configuration.columns ]);
    const compiled = useMemo(() => compileMasterColumns(aliases.map((column, index) => columnDefinition(column, index < configuration.frozenColumns))),
        [ aliases, configuration.frozenColumns ]);
    const editField = aliases.find((column) => column.command === "edit")?.field;
    const editable = configuration.editRoute !== null && editField !== undefined;
    const columns = useMemo(() => editable ? [ DataGridSelectionColumn, ...compiled ] : compiled, [ compiled, editable ]);
    const rowIds = useMemo(() => {
        const seen = new Set<string>();
        return new Map(rows.map((row, index) => {
            const key = editField === undefined ? null : integerRecordKey(row[editField]);
            if (key === null || seen.has(key)) return [ row, `row:${index}` ];
            seen.add(key);
            return [ row, key ];
        }));
    }, [ rows, editField ]);
    const cellRenderers = useMemo(() => ({ byPropertyName: Object.fromEntries(compiled.map((column, index) => {
        const alias = aliases[index]!;
        return [ column.propertyName, ({ row }: DataGridCellRendererContext) => <DataGridCell row={row} column={alias}
            onCommand={alias.command === "edit" && (!editable || integerRecordKey(row[alias.field]) === null) ? undefined : onCommand} /> ];
    })) }), [ aliases, compiled, editable, onCommand ]);
    const aliasesByField = useMemo(() => new Map(aliases.map((column) => [ column.field, column ])), [ aliases ]);

    return <div className="platform-data-grid">
        <DataGrid columns={columns} rows={rows} cellRenderers={cellRenderers} showGroupingPanel={false} pageSizeOptions={pageSizes}
            getRowKey={(row, index) => rowIds.get(row) ?? `row:${index}`}
            isRowSelectable={(row) => editable && rowIds.get(row)?.startsWith("row:") === false}
            labels={{ gridLabel: configuration.heading, selectAllRowsLabel: "Select all matching records",
                selectRowLabel: (row) => `Select record ${rowIds.get(row) ?? ""}`.trimEnd() }}
            refreshing={refreshing} onRefresh={onRefresh} exportFormats={[ "csv" ]}
            onExport={({ loadedRows, visibleColumnIds }) => {
                const visible = (visibleColumnIds ?? []).map((field) => aliasesByField.get(field)).filter((column) => column !== undefined);
                downloadDataGridCsv(loadedRows ?? rows, visible);
            }} />
    </div>;
}
