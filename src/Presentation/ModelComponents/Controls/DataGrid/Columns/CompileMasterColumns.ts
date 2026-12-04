import type { MasterColumn, MasterFormat } from "#platform/shared/Data/MasterData.ts";
import { compileDataGridValueStyles } from "#platform/controls/DataGrid/Formatting/CompileDataGridValueStyles.ts";
import type { CompiledDataGridColumn, DataGridCellKind } from "./DataGridColumnContracts.ts";

const Kinds: Readonly<Record<MasterFormat, DataGridCellKind>> = {
    BADGE: "badge",
    BOOLEAN: "boolean",
    DATE: "date",
    DATETIME: "dateTime",
    DATETIME_TZ: "dateTime",
    DURATION: "duration",
    FILE: "file",
    IMAGE: "image",
    LINK: "link",
    MONTH: "month",
    NUMBER: "number",
    TEXT: "text",
    TIME: "time",
    YEAR: "year",
};

/** Compiles one display definition using the same formatter as grid cells. */
function compileMasterColumn(definition: MasterColumn): CompiledDataGridColumn
{
    const action = definition.Action_Key;
    const propertyName = action === undefined ? definition.Field_Name : `action:${action}`;
    const kind = definition.Format_Key === undefined ? "action" : Kinds[definition.Format_Key];
    const ordinary = action === undefined && kind !== "image" && kind !== "file" && kind !== "link";

    return {
        actionId: action ?? null,
        aggregate: definition.Aggregate !== "NONE",
        alignment: definition.Alignment === "LEFT" ? "left" : definition.Alignment === "RIGHT" ? "right" : "center",
        decimalPlaces: definition.Decimal_Places ?? null,
        definition,
        displayName: definition.Column_Name,
        groupable: ordinary,
        hidden: definition.Is_Row_Version,
        kind,
        propertyName,
        searchable: ordinary,
        sortable: ordinary,
        valueStyles: compileDataGridValueStyles(definition),
    };
}

/** UI-owned selection column; it is not a database record field. */
export const DataGridSelectionColumn: CompiledDataGridColumn = {
    actionId: null,
    aggregate: false,
    alignment: "center",
    decimalPlaces: null,
    displayName: "Checkbox",
    groupable: false,
    hidden: false,
    kind: "selection",
    propertyName: "grid:select",
    searchable: false,
    sortable: false,
};

/** Compiles explicit definitions without inspecting, copying or renaming records. */
export function compileMasterColumns(definitions: readonly MasterColumn[]): readonly CompiledDataGridColumn[]
{
    return definitions.map(compileMasterColumn);
}
