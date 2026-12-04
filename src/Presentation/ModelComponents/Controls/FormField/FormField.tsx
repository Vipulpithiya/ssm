import { Form, type FormItemProps } from "antd";
import { createFormRules } from "#platform/shared/Forms/FormContracts.ts";
import type { FormFieldProps } from "./FormFieldProps.ts";

function createItemProps(props: FormFieldProps): FormItemProps<Record<string, unknown>>
{
    const rules = props.name === undefined ? undefined : createFormRules(props.requiredMessage, props.rules);
    const extra = props.extra ?? props.description;

    return {
        ...(extra === undefined ? {} : { extra }),
        ...(props.help === undefined ? {} : { help: props.help }),
        ...(props.htmlFor === undefined ? {} : { htmlFor: props.htmlFor }),
        ...(props.label === undefined ? {} : { label: props.label }),
        ...(props.name === undefined ? {} : { name: props.name }),
        ...(props.noStyle === undefined ? {} : { noStyle: props.noStyle }),
        ...(rules === undefined ? {} : { rules }),
        ...(props.valuePropName === undefined ? {} : { valuePropName: props.valuePropName }),
    };
}

/** Adds Ant Design label, binding and validation only when requested. */
export function FormField(props: FormFieldProps): React.JSX.Element
{
    const shouldWrap = props.name !== undefined
        || props.label !== undefined
        || props.description !== undefined
        || props.help !== undefined
        || props.extra !== undefined;
    if (!shouldWrap)
    {
        return props.children;
    }

    return <Form.Item {...createItemProps(props)}>{props.children}</Form.Item>;
}
