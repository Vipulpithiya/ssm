import type { SegmentedProps } from "antd";
import type { FormBindingProps } from "#platform/shared/Forms/FormContracts.ts";
import type { SelectValue } from "#platform/controls/Select/SelectContracts.ts";

/** Configures a strongly typed segmented field. */
export interface SegmentedControlProps<TValue extends SelectValue = SelectValue> extends FormBindingProps
{
    readonly block?: boolean;

    readonly disabled?: boolean;

    readonly id?: string;

    readonly onChange?: (value: TValue) => void;

    readonly options: SegmentedProps<TValue>["options"];

    readonly size?: SegmentedProps<TValue>["size"];

    readonly value?: TValue;

    readonly vertical?: boolean;
}
