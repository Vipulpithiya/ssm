import type { FormFieldProps } from "./FormField";

export function getFieldDescriptionIds({ error, helperText, info, messageId }: Pick<FormFieldProps, "error" | "helperText" | "info" | "messageId">): string | undefined
{
    if (messageId === undefined) return undefined;
    const statusId = error !== undefined || helperText !== undefined ? messageId : undefined;
    const infoId = info ? `${messageId}-info` : undefined;
    return [statusId, infoId].filter(Boolean).join(" ") || undefined;
}
