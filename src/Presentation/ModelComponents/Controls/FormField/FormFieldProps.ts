import type { ReactElement, ReactNode } from "react";
import type { FormBindingProps } from "#platform/shared/Forms/FormContracts.ts";

/** Configures shared form binding around one control. */
export interface FormFieldProps extends FormBindingProps
{
    readonly children: ReactElement;

    readonly extra?: ReactNode;

    readonly help?: ReactNode;

    readonly htmlFor?: string | undefined;

    readonly noStyle?: boolean | undefined;

    readonly valuePropName?: string | undefined;
}
