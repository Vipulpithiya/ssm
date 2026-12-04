import { Input } from "antd";
import { FormField } from "#platform/controls/FormField/FormField.tsx";
import type { TextAreaProps } from "./TextAreaProps.ts";

/** Renders an Ant Design multiline input with shared form behavior. */
export function TextArea(props: TextAreaProps): React.JSX.Element
{
    const { allowClear = true, description, label, name, nativeName, requiredMessage, rules, ...inputProps } = props;
    const control = <Input.TextArea allowClear={allowClear} {...inputProps} {...(nativeName === undefined ? {} : { name: nativeName })} />;

    return (
        <FormField description={description} htmlFor={inputProps.id} label={label} name={name} requiredMessage={requiredMessage} rules={rules}>
            {control}
        </FormField>
    );
}
