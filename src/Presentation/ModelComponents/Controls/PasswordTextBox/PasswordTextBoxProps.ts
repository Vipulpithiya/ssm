import type { Input } from "antd";
import type { ComponentProps } from "react";
import type { FormBindingProps } from "#platform/shared/Forms/FormContracts.ts";

type PasswordInputProps = ComponentProps<typeof Input.Password>;

/** Configures a password input with optional form binding. */
export interface PasswordTextBoxProps extends Omit<PasswordInputProps, "name">, FormBindingProps
{
    readonly nativeName?: string;
}
