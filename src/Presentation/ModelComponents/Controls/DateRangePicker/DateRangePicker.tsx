import { DatePicker as AntDatePicker } from "antd";
import { FormField } from "#platform/controls/FormField/FormField.tsx";
import type { DateRangePickerProps } from "./DateRangePickerProps.ts";

/** Renders a fixed calendar-date range with optional form binding. */
export function DateRangePicker(props: DateRangePickerProps): React.JSX.Element
{
    const { description, label, name, requiredMessage, rules, ...inputProps } = props;
    const htmlFor = typeof inputProps.id === "string" ? inputProps.id : inputProps.id?.start;
    const control = <AntDatePicker.RangePicker allowClear {...inputProps} format="DD-MMM-YYYY" picker="date" />;

    return (
        <FormField description={description} htmlFor={htmlFor} label={label} name={name} requiredMessage={requiredMessage} rules={rules}>
            {control}
        </FormField>
    );
}
