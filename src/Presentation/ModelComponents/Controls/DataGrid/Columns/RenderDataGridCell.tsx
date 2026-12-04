import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { formatDataGridAggregate } from "#platform/controls/DataGrid/Formatting/DataGridValueFormatter.ts";
import { DataGridCellContent } from "#platform/controls/DataGrid/Cells/DataGridCellContent/DataGridCellContent.tsx";
import { DataGridCellKinds } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import { DataGridSelectionCell } from "#platform/controls/DataGrid/Selection/DataGridSelectionCell/DataGridSelectionCell.tsx";
import type { RenderDataGridCellProps } from "./RenderDataGridCellProps.ts";

const EmptySearchTokens: readonly string[] = [];

/** Preserves cell component state across search and data updates without caching stale callbacks. */
export function renderDataGridCell<TRow extends DataGridRow = DataGridRow>(context: RenderDataGridCellProps<TRow>): React.ReactNode
{
    const metadata = context.column.columnDef.meta;
    if (metadata === undefined)
    {
        return null;
    }
    const { actionColumns, column, options, renderer } = metadata;
    const aggregated = context.cell.getIsAggregated();
    if (aggregated)
    {
        return formatDataGridAggregate(column, context.getValue(), options.formatOptions);
    }
    if (column.kind === DataGridCellKinds.Action)
    {
        if (context.row.getIsGrouped())
        {
            return null;
        }

        return (
            <div style={{ alignItems: "center", display: "flex", gap: 8, justifyContent: "center", whiteSpace: "nowrap", width: "100%" }}>
                {(actionColumns ?? []).map((action) => (
                    <DataGridCellContent
                        key={action.column.propertyName}
                        column={action.column}
                        row={context.row.original}
                        rowId={context.row.id}
                        rowIndex={context.row.index}
                        value={context.row.original[action.column.definition?.Field_Name ?? action.column.propertyName]}
                        {...(options.actionRegistry === undefined ? {} : { actionRegistry: options.actionRegistry })}
                        {...(action.renderer === undefined ? {} : { renderer: action.renderer })}
                    />
                ))}
            </div>
        );
    }
    if (column.kind === DataGridCellKinds.Selection)
    {
        return <DataGridSelectionCell label={options.labels.selectRowLabel(context.row.original)} row={context.row} />;
    }

    return (
        <DataGridCellContent
            column={column}
            row={context.row.original}
            rowId={context.row.id}
            rowIndex={context.row.index}
            value={context.row.original[column.definition?.Field_Name ?? column.propertyName]}
            wrap={context.wrap === true}
            searchTokens={options.searchTokens[column.propertyName] ?? EmptySearchTokens}
            {...(options.actionRegistry === undefined ? {} : { actionRegistry: options.actionRegistry })}
            {...(options.formatOptions === undefined ? {} : { formatOptions: options.formatOptions })}
            {...(renderer === undefined ? {} : { renderer })}
        />
    );
}
