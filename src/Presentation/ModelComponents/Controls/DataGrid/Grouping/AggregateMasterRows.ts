import type { MasterAggregate } from "#platform/shared/Data/MasterData.ts";
import type { CompiledDataGridColumn } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { masterComparable, type DataGridComparable } from "#platform/controls/DataGrid/Formatting/DataGridDefinitionValues.ts";

function improvesRange(value: Exclude<DataGridComparable, null | undefined>, best: Exclude<DataGridComparable, null>, minimum: boolean): boolean
{
    return best === undefined || typeof value === typeof best && (minimum ? value < best : value > best);
}

function aggregateResult(aggregate: MasterAggregate, sum: number, count: number, result: unknown): unknown
{
    switch (aggregate)
    {
        case "COUNT": return count;
        case "SUM": return Number.isFinite(sum) ? sum : undefined;
        case "AVERAGE": return count === 0 || !Number.isFinite(sum) ? undefined : sum / count;
        case "MIN":
        case "MAX": return result;
        case "NONE": return undefined;
        default: return undefined;
    }
}

/** Collects original leaf records without copying a flat dataset. */
export function collectDataGridLeafRows<TRow extends DataGridRow>(rows: readonly TRow[], getSubRows?: (row: TRow) => readonly TRow[] | undefined): readonly TRow[]
{
    if (getSubRows === undefined)
    {
        return rows;
    }

    return rows.flatMap((row) =>
    {
        const children = getSubRows(row);

        return children === undefined || children.length === 0 ? [ row ] : collectDataGridLeafRows(children, getSubRows);
    });
}

/** Aggregates raw leaf records once, retaining the original MIN/MAX value for display. */
export function aggregateMasterRows(column: CompiledDataGridColumn, rows: readonly DataGridRow[]): unknown
{
    const definition = column.definition;
    const aggregate = definition?.Aggregate ?? (column.aggregate ? "SUM" : "NONE");
    if (aggregate === "NONE")
    {
        return undefined;
    }
    let count = 0;
    let sum = 0;
    let result: unknown;
    let best: Exclude<DataGridComparable, null>;
    for (const row of rows)
    {
        const value = row[definition?.Field_Name ?? column.propertyName];
        if (value === null || value === undefined)
        {
            continue;
        }
        if (aggregate === "COUNT")
        {
            count += 1;
            continue;
        }
        if (aggregate === "SUM" || aggregate === "AVERAGE")
        {
            const number = value;
            if (typeof number === "number" && Number.isFinite(number))
            {
                count += 1;
                sum += number;
            }
            continue;
        }
        const comparable = masterComparable(value, definition?.Format_Key);
        if (comparable === null || comparable === undefined)
        {
            continue;
        }
        if (improvesRange(comparable, best, aggregate === "MIN"))
        {
            best = comparable;
            result = value;
        }
    }

    return aggregateResult(aggregate, sum, count, result);
}
