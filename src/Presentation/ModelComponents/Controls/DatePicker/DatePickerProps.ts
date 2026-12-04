import type { DatePickerProps as AntDatePickerProps } from "antd";
import type { FormBindingProps } from "#platform/shared/Forms/FormContracts.ts";

/** Represents the supported date-picker precision. */
export type DatePickerMode = "date" | "month" | "year";

/** Configures a date picker with optional form binding. */
export interface DatePickerProps extends Omit<AntDatePickerProps, "format" | "name" | "picker">, FormBindingProps
{
    readonly picker?: DatePickerMode;
}
