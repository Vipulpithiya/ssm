import type { MasterColumn, MasterFormat, MasterValueStyle } from "#platform/shared/Data/MasterData.ts";
import type { CompiledDataGridValueStyle } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import { masterComparable, type DataGridComparable } from "./DataGridDefinitionValues.ts";

interface Operand
{
    readonly boolean: boolean | undefined;

    readonly formatted: DataGridComparable;

    readonly number: number | undefined;

    readonly text: string;
}

function prepareOperand(value: string, format: MasterFormat | undefined): Operand
{
    const number = value.trim().length > 0 && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/u.test(value) ? Number(value) : Number.NaN;

    return { text: value, number: Number.isFinite(number) ? number : undefined, boolean: value === "true" ? true : value === "false" ? false : undefined, formatted: masterComparable(value, format) };
}

function operandValue(operand: Operand, raw: unknown, format: MasterFormat | undefined): DataGridComparable
{
    if (format === "DATE" || format === "DATETIME" || format === "DATETIME_TZ" || format === "MONTH" || format === "YEAR" || format === "TIME")
    {
        return operand.formatted;
    }

    return typeof raw === "number" ? operand.number : typeof raw === "boolean" ? operand.boolean : typeof raw === "string" ? operand.text : undefined;
}

function compare(left: DataGridComparable, right: DataGridComparable): number | undefined
{
    if (typeof left === "number" && typeof right === "number" || typeof left === "string" && typeof right === "string")
    {
        return left === right ? 0 : left < right ? -1 : 1;
    }

    return typeof left === "boolean" && typeof right === "boolean" ? Number(left) - Number(right) : undefined;
}

function compileStyle(style: MasterValueStyle, format: MasterFormat | undefined): CompiledDataGridValueStyle
{
    const lower = style.Value === undefined ? undefined : prepareOperand(style.Value, format);
    const upper = style.Upper_Value === undefined ? undefined : prepareOperand(style.Upper_Value, format);

    return {
        style,
        matches: (value): boolean =>
        {
            if (style.Rule_Operation === "IsNull")
            {
                return value === null;
            }
            if (style.Rule_Operation === "IsNotNull")
            {
                return value !== null && value !== undefined;
            }
            if (lower === undefined || value === null || value === undefined)
            {
                return false;
            }
            const comparable = masterComparable(value, format);
            const order = compare(comparable, operandValue(lower, value, format));
            if (order === undefined)
            {
                return false;
            }
            switch (style.Rule_Operation)
            {
                case "Equals": return order === 0;
                case "NotEquals": return order !== 0;
                case "GreaterThan": return order > 0;
                case "GreaterThanOrEqual": return order >= 0;
                case "LessThan": return order < 0;
                case "LessThanOrEqual": return order <= 0;
                case "Between":
                {
                    const end = upper === undefined ? undefined : compare(comparable, operandValue(upper, value, format));

                    return order >= 0 && end !== undefined && end <= 0;
                }
                default: return false;
            }
        },
    };
}

/** Prepares invariant operands once; raw row values remain unchanged. */
export function compileDataGridValueStyles(column: MasterColumn): readonly CompiledDataGridValueStyle[]
{
    return column.Value_Styles?.map((style) => compileStyle(style, column.Format_Key)) ?? [];
}
