import type { FormRule } from "antd";
import type { ReactNode } from "react";

/** Represents an Ant Design form field path. */
export type FormFieldName = string | number | (string | number)[];

/** Represents immutable application-supplied validation rules. */
export type FormFieldRules = readonly FormRule[];

/** Adds optional form binding and validation to a control. */
export interface FormBindingProps
{
    readonly description?: ReactNode;

    readonly label?: ReactNode;

    readonly name?: FormFieldName | undefined;

    readonly requiredMessage?: string | undefined;

    readonly rules?: FormFieldRules | undefined;
}

function isFormFieldNamePart(value: unknown): value is string | number
{
    return typeof value === "string" ? value.length > 0 : typeof value === "number" && Number.isFinite(value);
}

/** Validates a dynamic value before it is used as an Ant Design field path. */
export function isFormFieldName(value: unknown): value is FormFieldName
{
    return isFormFieldNamePart(value) || (Array.isArray(value) && value.length > 0 && value.every(isFormFieldNamePart));
}

/** Creates a fresh rule collection without mutating application-owned rules. */
export function createFormRules(requiredMessage?: string, rules?: FormFieldRules): FormRule[] | undefined
{
    const result: FormRule[] = requiredMessage === undefined
        ? []
        : [ { message: requiredMessage, required: true } ];
    if (rules !== undefined)
    {
        result.push(...rules);
    }

    return result.length === 0 ? undefined : result;
}
