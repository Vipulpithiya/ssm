import type { SelectBaseProps, SelectValue } from "#platform/controls/Select/SelectContracts.ts";

/** Configures a strongly typed single-selection field. */
export interface DropDownListProps<TValue extends SelectValue = SelectValue> extends SelectBaseProps<TValue>
{
    readonly onChange?: (value: TValue | null) => void;

    readonly value?: TValue | null;
}
