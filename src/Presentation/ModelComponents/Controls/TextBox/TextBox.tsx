import { Input } from "antd";
import { FormField } from "#platform/controls/FormField/FormField.tsx";
import type { TextBoxProps } from "./TextBoxProps.ts";

/** Renders an Ant Design text input with shared form behavior. */
export function TextBox(props: TextBoxProps): React.JSX.Element
{
    const { allowClear = true, description, label, name, nativeName, requiredMessage, rules, ...inputProps } = props;
    const control = <Input allowClear={allowClear} {...inputProps} {...(nativeName === undefined ? {} : { name: nativeName })} />;

    return (
        <FormField description={description} htmlFor={inputProps.id} label={label} name={name} requiredMessage={requiredMessage} rules={rules}>
            {control}
        </FormField>
    );
}
