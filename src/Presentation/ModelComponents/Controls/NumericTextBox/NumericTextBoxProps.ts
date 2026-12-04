import type { InputNumberProps } from "antd";
import type { FormBindingProps } from "#platform/shared/Forms/FormContracts.ts";

/** Configures a numeric input with optional form binding. */
export interface NumericTextBoxProps extends Omit<InputNumberProps<number>, "name">, FormBindingProps
{
    readonly nativeName?: string;

    /** Shows an in-field clear action for editable values, including zero. Defaults to true. */
    readonly allowClear?: boolean;
}
