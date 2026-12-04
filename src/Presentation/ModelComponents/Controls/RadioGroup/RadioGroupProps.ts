import type { RadioGroupProps as AntRadioGroupProps } from "antd";
import type { ReactNode } from "react";
import type { FormBindingProps } from "#platform/shared/Forms/FormContracts.ts";
import type { SelectValue } from "#platform/controls/Select/SelectContracts.ts";

/** Represents one radio choice. */
export interface ChoiceOption<TValue extends SelectValue = SelectValue>
{
    readonly disabled?: boolean;

    readonly label: ReactNode;

    readonly value: TValue;
}

/** Configures a strongly typed radio group. */
export interface RadioGroupProps<TValue extends SelectValue = SelectValue> extends FormBindingProps
{
    readonly buttonStyle?: AntRadioGroupProps["buttonStyle"];

    readonly disabled?: boolean;

    readonly id?: string;

    readonly nativeName?: string;

    readonly onChange?: (value: TValue) => void;

    readonly optionType?: AntRadioGroupProps["optionType"];

    readonly options: readonly ChoiceOption<TValue>[];

    readonly size?: AntRadioGroupProps["size"];

    readonly value?: TValue;
}
