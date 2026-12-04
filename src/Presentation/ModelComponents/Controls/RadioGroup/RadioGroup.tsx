import { Radio, type CheckboxOptionType, type RadioChangeEvent, type RadioGroupProps as AntRadioGroupProps } from "antd";
import { useCallback, useMemo } from "react";
import { FormField } from "#platform/controls/FormField/FormField.tsx";
import type { SelectValue } from "#platform/controls/Select/SelectContracts.ts";
import type { ChoiceOption, RadioGroupProps } from "./RadioGroupProps.ts";

function findChoiceValue<TValue extends SelectValue>(options: readonly ChoiceOption<TValue>[], value: unknown): TValue | undefined
{
    return options.find((option): boolean => option.value === value)?.value;
}

/** Renders a strongly typed Ant Design radio group. */
export function RadioGroup<TValue extends SelectValue = SelectValue>(props: RadioGroupProps<TValue>): React.JSX.Element
{
    const { onChange, options: suppliedOptions } = props;
    const options = useMemo<CheckboxOptionType[]>(() => suppliedOptions.map((option): CheckboxOptionType => ({
        label: option.label,
        value: option.value,
        ...(option.disabled === undefined ? {} : { disabled: option.disabled }),
    })), [ suppliedOptions ]);
    const handleChange = useCallback((event: RadioChangeEvent): void =>
    {
        const value: unknown = event.target.value;
        const selectedValue = findChoiceValue(suppliedOptions, value);
        if (selectedValue !== undefined)
        {
            onChange?.(selectedValue);
        }
    }, [ onChange, suppliedOptions ]);
    const groupProps: AntRadioGroupProps = {
        options,
        onChange: handleChange,
        ...(props.buttonStyle === undefined ? {} : { buttonStyle: props.buttonStyle }),
        ...(props.disabled === undefined ? {} : { disabled: props.disabled }),
        ...(props.id === undefined ? {} : { id: props.id }),
        ...(props.nativeName === undefined ? {} : { name: props.nativeName }),
        ...(props.optionType === undefined ? {} : { optionType: props.optionType }),
        ...(props.size === undefined ? {} : { size: props.size }),
        ...(props.name !== undefined || props.value === undefined ? {} : { value: props.value }),
    };
    const control = <Radio.Group {...groupProps} />;

    return (
        <FormField description={props.description} htmlFor={props.id} label={props.label} name={props.name} requiredMessage={props.requiredMessage} rules={props.rules}>
            {control}
        </FormField>
    );
}
