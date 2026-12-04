import type { DatePicker } from "antd";
import type { ComponentProps } from "react";
import type { FormBindingProps } from "#platform/shared/Forms/FormContracts.ts";

type AntDateRangePickerProps = ComponentProps<typeof DatePicker.RangePicker>;

/** Configures a calendar-date range with optional form binding. */
export interface DateRangePickerProps extends Omit<AntDateRangePickerProps, "format" | "name" | "picker" | "showTime">, FormBindingProps
{
}
