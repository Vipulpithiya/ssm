import { Segmented, type SegmentedProps } from "antd";
import { FormField } from "#platform/controls/FormField/FormField.tsx";
import type { SelectValue } from "#platform/controls/Select/SelectContracts.ts";
import type { SegmentedControlProps } from "./SegmentedControlProps.ts";

/** Renders a strongly typed Ant Design segmented field. */
export function SegmentedControl<TValue extends SelectValue = SelectValue>(props: SegmentedControlProps<TValue>): React.JSX.Element
{
    const segmentedProps: SegmentedProps<TValue> = {
        options: props.options,
        ...(props.block === undefined ? {} : { block: props.block }),
        ...(props.disabled === undefined ? {} : { disabled: props.disabled }),
        ...(props.id === undefined ? {} : { id: props.id }),
        ...(props.onChange === undefined ? {} : { onChange: props.onChange }),
        ...(props.size === undefined ? {} : { size: props.size }),
        ...(props.vertical === undefined ? {} : { vertical: props.vertical }),
        ...(props.name !== undefined || props.value === undefined ? {} : { value: props.value }),
    };
    const control = <Segmented<TValue> {...segmentedProps} />;

    return (
        <FormField description={props.description} htmlFor={props.id} label={props.label} name={props.name} requiredMessage={props.requiredMessage} rules={props.rules}>
            {control}
        </FormField>
    );
}
