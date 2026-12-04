import type { SwitchProps as AntSwitchProps } from "antd";
import type { FormBindingProps } from "#platform/shared/Forms/FormContracts.ts";

/** Configures a switch with optional form binding. */
export interface SwitchProps extends AntSwitchProps, FormBindingProps
{
    readonly ariaLabel?: string;
}
