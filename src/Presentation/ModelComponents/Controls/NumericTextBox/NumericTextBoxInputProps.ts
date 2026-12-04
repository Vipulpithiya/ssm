import type { InputNumberProps } from "antd";

/** Defines the numeric renderer's form binding and optional clear action. */
export interface NumericTextBoxInputProps extends InputNumberProps<number>
{
    /** Applies the owning control's scoped clear-button presentation. */
    readonly clearClassName: string;

    /** Enables the local clear action when the value is editable. */
    readonly allowClear?: boolean;
}
