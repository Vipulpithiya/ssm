import type { InputProps } from "antd";
import type { FormBindingProps } from "#platform/shared/Forms/FormContracts.ts";

/** Configures a text input with optional form binding. */
export interface TextBoxProps extends Omit<InputProps, "name">, FormBindingProps
{
    readonly nativeName?: string;
}
