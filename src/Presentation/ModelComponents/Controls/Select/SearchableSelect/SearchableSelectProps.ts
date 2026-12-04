import type { SelectBaseProps, SelectValue } from "#platform/controls/Select/SelectContracts.ts";

/** Configures the internal renderer shared by single and multiple fields. */
export interface SearchableSelectProps<TValue extends SelectValue, TSelectedValue> extends SelectBaseProps<TValue>
{
    readonly maxCount?: number;

    readonly maxTagCount?: number;

    readonly mode?: "multiple";

    readonly onChange?: ((value: TSelectedValue) => void) | undefined;

    readonly value?: TSelectedValue | undefined;
}
