import { DatePicker as AntDatePicker } from "antd";
import { FormField } from "#platform/controls/FormField/FormField.tsx";
import type { DatePickerMode, DatePickerProps } from "./DatePickerProps.ts";

const DatePickerFormats: Readonly<Record<DatePickerMode, string>> = {
    date: "DD-MMM-YYYY",
    month: "MMM-YYYY",
    year: "YYYY",
};

/** Renders a fixed date, month or year format with optional form binding. */
export function DatePicker(props: DatePickerProps): React.JSX.Element
{
    const { description, label, name, picker = "date", requiredMessage, rules, ...inputProps } = props;
    const control = <AntDatePicker allowClear {...inputProps} format={DatePickerFormats[picker]} picker={picker} />;

    return (
        <FormField description={description} htmlFor={inputProps.id} label={label} name={name} requiredMessage={requiredMessage} rules={rules}>
            {control}
        </FormField>
    );
}
