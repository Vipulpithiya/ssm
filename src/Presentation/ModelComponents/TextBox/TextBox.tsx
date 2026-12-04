import { Input, type InputProps } from "antd";
import { useId, type ChangeEvent } from "react";
import { getFieldDescriptionIds } from "../FormField/FieldDescriptionIds";
import { FormField } from "../FormField/FormField";

export interface TextBoxProps
{
    readonly allowClear?: InputProps["allowClear"];
    readonly autoComplete?: string;
    readonly autoFocus?: boolean;
    readonly disabled?: boolean;
    readonly error?: string;
    readonly helperText?: string;
    readonly hideLabel?: boolean;
    readonly id?: string;
    readonly info?: string;
    readonly label: string;
    readonly maxLength?: number;
    readonly name?: string;
    readonly placeholder?: string;
    readonly readOnly?: boolean;
    readonly required?: boolean;
    readonly showCount?: InputProps["showCount"];
    readonly showRequiredMark?: boolean;
    readonly tabIndex?: number;
    readonly value?: string;
    readonly defaultValue?: string;
    readonly onBlur?: React.FocusEventHandler<HTMLInputElement>;
    readonly onChange?: (value: string) => void;
}

interface InputFieldProps extends TextBoxProps
{
    readonly type?: "password";
    readonly showVisibilityToggle?: boolean;
}

export function InputField({
    id, label, hideLabel = false, info, error, helperText, type, showRequiredMark = false, showVisibilityToggle, value, defaultValue, onChange, ...inputProps
}: InputFieldProps): React.JSX.Element
{
    const uniqueId = useId();
    const controlId = id ?? uniqueId;
    const messageId = `${controlId}-message`;
    const fieldMessages = { error, helperText, info, messageId };
    const markedRequired = showRequiredMark && inputProps.required === true;
    const controlProps = {
        ...inputProps,
        ...(value === undefined ? { defaultValue } : { value }),
        id: controlId,
        "aria-label": hideLabel || markedRequired ? label : undefined,
        "aria-describedby": getFieldDescriptionIds(fieldMessages),
        "aria-invalid": error !== undefined || undefined,
        onChange: (event: ChangeEvent<HTMLInputElement>): void => onChange?.(event.currentTarget.value),
    };

    return (
        <FormField {...fieldMessages} controlId={controlId} label={hideLabel ? undefined : label} required={markedRequired}>
            {type === "password"
                ? <Input.Password {...controlProps} visibilityToggle={showVisibilityToggle ?? false} />
                : <Input {...controlProps} />}
        </FormField>
    );
}

export function TextBox(props: TextBoxProps): React.JSX.Element
{
    return <InputField {...props} />;
}
