/** Column presentation contracts consumed by the shared controls. */
export type MasterFormat = "BADGE" | "BOOLEAN" | "DATE" | "DATETIME" | "DATETIME_TZ" | "DURATION" | "FILE" | "IMAGE" | "LINK" | "MONTH" | "NUMBER" | "TEXT" | "TIME" | "YEAR";

export type MasterAggregate = "AVERAGE" | "COUNT" | "MAX" | "MIN" | "NONE" | "SUM";

export type MasterRuleOperation = "Between" | "Equals" | "GreaterThan" | "GreaterThanOrEqual" | "IsNotNull" | "IsNull" | "LessThan" | "LessThanOrEqual" | "NotEquals";

export type MasterColorToken = "default" | "error" | "info" | "success" | "warning";

export interface MasterValueStyle
{
    readonly Color_Token: MasterColorToken;
    readonly Display_Text?: string;
    readonly Rule_Operation: MasterRuleOperation;
    readonly Upper_Value?: string;
    readonly Value?: string;
}

export interface MasterColumn
{
    readonly Action_Key?: string;
    readonly Aggregate: MasterAggregate;
    readonly Alignment: "CENTER" | "LEFT" | "RIGHT";
    readonly Column_Name: string;
    readonly Column_Pin: "LEFT" | "NONE" | "RIGHT";
    readonly Decimal_Places?: number;
    readonly Field_Name: string;
    readonly Format_Key?: MasterFormat;
    readonly Is_Key: boolean;
    readonly Is_Row_Version: boolean;
    readonly Is_Visible: boolean;
    readonly Tooltip_Field?: string;
    readonly Use_Grouping: boolean;
    readonly Value_Styles?: readonly MasterValueStyle[];
}
