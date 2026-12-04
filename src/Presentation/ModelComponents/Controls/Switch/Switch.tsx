import { Switch as AntSwitch } from "antd";
import { FormField } from "#platform/controls/FormField/FormField.tsx";
import type { SwitchProps } from "./SwitchProps.ts";

/** Renders an Ant Design switch with correct checked-value form binding. */
export function Switch(props: SwitchProps): React.JSX.Element
{
    const { ariaLabel, description, label, name, requiredMessage, rules, ...switchProps } = props;
    const control = <AntSwitch {...switchProps} {...(ariaLabel === undefined ? {} : { "aria-label": ariaLabel })} />;

    return (
        <FormField description={description} htmlFor={switchProps.id} label={label} name={name} requiredMessage={requiredMessage} rules={rules} valuePropName="checked">
            {control}
        </FormField>
    );
}
