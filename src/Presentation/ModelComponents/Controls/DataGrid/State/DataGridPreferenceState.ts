import { functionalUpdate, type ColumnOrderState, type ColumnPinningState, type ColumnVisibilityState, type Updater } from "@tanstack/react-table";
import { DataGridCellKinds, type CompiledDataGridColumn } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import { createDataGridPreferences, type DataGridConfiguration, type DataGridPreferences } from "#platform/controls/DataGrid/Contracts/DataGridConfiguration.ts";
import type { DataGridColumnSetting } from "#platform/controls/DataGrid/Settings/DataGridSettingsDrawer/DataGridSettingsDrawerProps.ts";

function technicalColumnIds(columns: readonly CompiledDataGridColumn[]): ReadonlySet<string>
{
    const ids = new Set<string>();
    for (const column of columns)
    {
        if (column.kind === DataGridCellKinds.Action || column.kind === DataGridCellKinds.Selection)
        {
            ids.add(column.propertyName);
        }
    }

    return ids;
}

/** Keeps row actions and selection at the start without mixing them into user data-column order. */
export function withDataGridTechnicalColumns(preferences: DataGridPreferences, columns: readonly CompiledDataGridColumn[]): DataGridPreferences
{
    const technical = technicalColumnIds(columns);
    const ids = [ ...technical ];
    const startsWithTechnical = (order: readonly string[]): boolean => ids.every((id, index) => order[index] === id) && order.slice(ids.length).every((id) => !technical.has(id));
    if (startsWithTechnical(preferences.columnOrder) && startsWithTechnical(preferences.pinnedLeft) && preferences.pinnedRight.every((id) => !technical.has(id)))
    {
        return preferences;
    }

    return {
        ...preferences,
        columnOrder: [ ...technical, ...preferences.columnOrder.filter((id) => !technical.has(id)) ],
        pinnedLeft: [ ...technical, ...preferences.pinnedLeft.filter((id) => !technical.has(id)) ],
        pinnedRight: preferences.pinnedRight.filter((id) => !technical.has(id)),
    };
}

/** Converts persisted pinning preferences into logical TanStack regions. */
export function toTableColumnPinning(preferences: Pick<DataGridPreferences, "pinnedLeft" | "pinnedRight">): ColumnPinningState
{
    return { end: [ ...preferences.pinnedRight ], start: [ ...preferences.pinnedLeft ] };
}

/** Applies committed column-order state to preferences. */
export function withColumnOrder(preferences: DataGridPreferences, updater: Updater<ColumnOrderState>): DataGridPreferences
{
    const requested = functionalUpdate(updater, [ ...preferences.columnOrder ]);
    const known = new Set(preferences.columnOrder);
    const columnOrder = [ ...new Set([ ...requested.filter((id) => known.has(id)), ...preferences.columnOrder ]) ];
    const pinnedLeft = new Set(preferences.pinnedLeft);
    const pinnedRight = new Set(preferences.pinnedRight);

    return { ...preferences, columnOrder, pinnedLeft: columnOrder.filter((id) => pinnedLeft.has(id)), pinnedRight: columnOrder.filter((id) => pinnedRight.has(id)) };
}

/** Applies committed column visibility to preferences. */
export function withColumnVisibility(preferences: DataGridPreferences, updater: Updater<ColumnVisibilityState>): DataGridPreferences
{
    return { ...preferences, columnVisibility: functionalUpdate(updater, { ...preferences.columnVisibility }) };
}

/** Applies logical TanStack pinning state to persisted preferences. */
export function withColumnPinning(preferences: DataGridPreferences, updater: Updater<ColumnPinningState>): DataGridPreferences
{
    const next = functionalUpdate(updater, toTableColumnPinning(preferences));

    return { ...preferences, pinnedLeft: next.start, pinnedRight: next.end };
}

function columnRegion(preferences: DataGridPreferences, propertyName: string): readonly string[]
{
    if (preferences.pinnedLeft.includes(propertyName))
    {
        return preferences.pinnedLeft;
    }
    if (preferences.pinnedRight.includes(propertyName))
    {
        return preferences.pinnedRight;
    }
    const pinnedIds = new Set([ ...preferences.pinnedLeft, ...preferences.pinnedRight ]);

    return preferences.columnOrder.filter((id) => !pinnedIds.has(id));
}

/** Moves a column within its logical pin region, preserving hidden columns and unrelated regions. */
export function reorderDataGridColumn(preferences: DataGridPreferences, propertyName: string, targetPropertyName: string): DataGridPreferences
{
    const region = [ ...columnRegion(preferences, propertyName) ];
    const index = region.indexOf(propertyName);
    const targetIndex = region.indexOf(targetPropertyName);
    if (index < 0 || targetIndex < 0 || index === targetIndex)
    {
        return preferences;
    }
    region.splice(index, 1);
    region.splice(targetIndex, 0, propertyName);
    const regionIds = new Set(region);
    let nextIndex = 0;
    const columnOrder = preferences.columnOrder.map((id): string =>
    {
        if (!regionIds.has(id))
        {
            return id;
        }
        const next = region[nextIndex] ?? id;
        nextIndex += 1;

        return next;
    });

    return {
        ...preferences,
        columnOrder,
        pinnedLeft: preferences.pinnedLeft.includes(propertyName) ? region : preferences.pinnedLeft,
        pinnedRight: preferences.pinnedRight.includes(propertyName) ? region : preferences.pinnedRight,
    };
}

/** Pins one column to a logical edge or removes it from both pinned regions. */
export function pinDataGridColumn(preferences: DataGridPreferences, propertyName: string, position: false | "end" | "start"): DataGridPreferences
{
    const pinnedLeft = preferences.pinnedLeft.filter((columnId) => columnId !== propertyName);
    const pinnedRight = preferences.pinnedRight.filter((columnId) => columnId !== propertyName);
    if (position === "start")
    {
        pinnedLeft.push(propertyName);
    }
    else if (position === "end")
    {
        pinnedRight.push(propertyName);
    }

    return { ...preferences, pinnedLeft, pinnedRight };
}

/** Lists configurable column identifiers in source order. */
export function createDataGridColumnIds(columns: readonly CompiledDataGridColumn[]): readonly string[]
{
    const result: string[] = [];
    for (const column of columns)
    {
        if (!column.hidden)
        {
            result.push(column.propertyName);
        }
    }

    return result;
}

/** Creates ordered settings rows without scanning dataset rows. */
export function createDataGridColumnSettings(columns: readonly CompiledDataGridColumn[], preferences: DataGridPreferences): readonly DataGridColumnSetting[]
{
    const columnsById = new Map<string, CompiledDataGridColumn>();
    for (const column of columns)
    {
        if (!column.hidden)
        {
            columnsById.set(column.propertyName, column);
        }
    }
    const orderedColumns: CompiledDataGridColumn[] = [];
    let visibleCount = 0;
    const pinnedIds = new Set([ ...preferences.pinnedLeft, ...preferences.pinnedRight ]);
    const columnOrder = [ ...new Set([ ...preferences.pinnedLeft, ...preferences.columnOrder.filter((id) => !pinnedIds.has(id)), ...preferences.pinnedRight, ...columnsById.keys() ]) ];
    for (const columnId of columnOrder)
    {
        const column = columnsById.get(columnId);
        if (column !== undefined)
        {
            orderedColumns.push(column);
            visibleCount += preferences.columnVisibility[column.propertyName] === false ? 0 : 1;
        }
    }
    const pinnedStart = new Set(preferences.pinnedLeft);
    const pinnedEnd = new Set(preferences.pinnedRight);
    const result: DataGridColumnSetting[] = [];
    for (const column of orderedColumns)
    {
        result.push({
            canHide: visibleCount > 1,
            column,
            pinned: pinnedStart.has(column.propertyName) ? "start" : pinnedEnd.has(column.propertyName) ? "end" : false,
            visible: preferences.columnVisibility[column.propertyName] !== false,
        });
    }

    return result;
}

/** Builds initial layout from definitions, independently of stored user choices. */
export function createDataGridDefinitionPreferences(columns: readonly CompiledDataGridColumn[], configuration: DataGridConfiguration): DataGridPreferences
{
    const preferences = createDataGridPreferences(configuration);
    const columnOrder: string[] = [];
    const columnVisibility: Record<string, boolean> = {};
    const grouping: string[] = [];
    const pinnedLeft: string[] = [];
    const pinnedRight: string[] = [];
    for (const column of columns)
    {
        columnOrder.push(column.propertyName);
        columnVisibility[column.propertyName] = column.definition?.Is_Visible ?? !column.hidden;
        if (column.groupable && column.definition?.Use_Grouping === true)
        {
            grouping.push(column.propertyName);
        }
        if (column.definition?.Column_Pin === "LEFT")
        {
            pinnedLeft.push(column.propertyName);
        }
        else if (column.definition?.Column_Pin === "RIGHT")
        {
            pinnedRight.push(column.propertyName);
        }
    }

    return { ...preferences, columnOrder, columnVisibility, grouping, pinnedLeft, pinnedRight };
}
