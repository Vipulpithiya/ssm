import type { CheckboxProps as AntCheckboxProps } from "antd";
import type { ReactNode } from "react";
import type { FormBindingProps } from "#platform/shared/Forms/FormContracts.ts";

/** Configures a checkbox with optional form binding. */
export interface CheckboxProps extends Omit<AntCheckboxProps, "children" | "name" | "value">, FormBindingProps
{
    readonly nativeName?: string;

    readonly noStyle?: boolean;

    readonly text?: ReactNode;
}
