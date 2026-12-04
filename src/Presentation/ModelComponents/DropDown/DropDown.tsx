import { Select } from "antd";
import { useId } from "react";
import { getFieldDescriptionIds } from "../FormField/FieldDescriptionIds";
import { FormField } from "../FormField/FormField";

export interface DropDownOption
{
    readonly text: string;
    readonly value: string | number;
    readonly disabled?: boolean;
}

export interface DropDownProps
{
    readonly disabled?: boolean;
    readonly error?: string;
    readonly helperText?: string;
    readonly id?: string;
    readonly info?: string;
    readonly label: string;
    readonly options: readonly DropDownOption[];
    readonly tabIndex?: number;
    readonly value?: string | number | null;
    readonly onBlur?: () => void;
    readonly onChange?: (value: string | number | null) => void;
}

const optionFields = { label: "text", value: "value" };

export function DropDown({
    disabled, error, helperText, id, info, label, options, tabIndex, value, onBlur, onChange,
}: DropDownProps): React.JSX.Element
{
    const uniqueId = useId();
    const controlId = id ?? uniqueId;
    const messageId = `${controlId}-message`;
    const fieldMessages = { error, helperText, info, messageId };

    return (
        <FormField {...fieldMessages} controlId={controlId} label={label}>
            <Select<string | number | null, DropDownOption>
                aria-describedby={getFieldDescriptionIds(fieldMessages)}
                aria-invalid={error !== undefined || undefined}
                disabled={disabled}
                fieldNames={optionFields}
                id={controlId}
                options={[...options]}
                tabIndex={tabIndex}
                value={value ?? null}
                onBlur={onBlur}
                onChange={(selected): void => onChange?.(selected ?? null)}
            />
        </FormField>
    );
}
