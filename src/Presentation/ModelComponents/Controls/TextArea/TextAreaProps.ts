import type { Input } from "antd";
import type { ComponentProps } from "react";
import type { FormBindingProps } from "#platform/shared/Forms/FormContracts.ts";

type AntTextAreaProps = ComponentProps<typeof Input.TextArea>;

/** Configures a multiline text input with optional form binding. */
export interface TextAreaProps extends Omit<AntTextAreaProps, "name">, FormBindingProps
{
    readonly nativeName?: string;
}
