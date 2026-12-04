import type { SelectBaseProps, SelectValue } from "#platform/controls/Select/SelectContracts.ts";

/** Configures a strongly typed multiple-selection field. */
export interface MultiSelectProps<TValue extends SelectValue = SelectValue> extends SelectBaseProps<TValue>
{
    readonly maxCount?: number;

    readonly maxTagCount?: number;

    readonly onChange?: (value: readonly TValue[]) => void;

    readonly value?: readonly TValue[];
}
