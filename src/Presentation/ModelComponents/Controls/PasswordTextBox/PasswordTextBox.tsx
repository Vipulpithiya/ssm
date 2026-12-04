import { Input } from "antd";
import { FormField } from "#platform/controls/FormField/FormField.tsx";
import type { PasswordTextBoxProps } from "./PasswordTextBoxProps.ts";

/** Renders an Ant Design password input without overriding browser autocomplete policy. */
export function PasswordTextBox(props: PasswordTextBoxProps): React.JSX.Element
{
    const { allowClear = true, description, label, name, nativeName, requiredMessage, rules, ...inputProps } = props;
    const control = <Input.Password allowClear={allowClear} {...inputProps} {...(nativeName === undefined ? {} : { name: nativeName })} />;

    return (
        <FormField description={description} htmlFor={inputProps.id} label={label} name={name} requiredMessage={requiredMessage} rules={rules}>
            {control}
        </FormField>
    );
}
