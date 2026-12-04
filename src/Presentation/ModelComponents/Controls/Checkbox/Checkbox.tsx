import { Checkbox as AntCheckbox } from "antd";
import { FormField } from "#platform/controls/FormField/FormField.tsx";
import type { CheckboxProps } from "./CheckboxProps.ts";

/** Renders an Ant Design checkbox with correct checked-value form binding. */
export function Checkbox(props: CheckboxProps): React.JSX.Element
{
    const { description, label, name, nativeName, noStyle, requiredMessage, rules, text, ...checkboxProps } = props;
    const control = <AntCheckbox {...checkboxProps} {...(nativeName === undefined ? {} : { name: nativeName })}>{text}</AntCheckbox>;

    return (
        <FormField description={description} htmlFor={checkboxProps.id} label={label} name={name} noStyle={noStyle} requiredMessage={requiredMessage} rules={rules} valuePropName="checked">
            {control}
        </FormField>
    );
}
