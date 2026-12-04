import { FormField } from "#platform/controls/FormField/FormField.tsx";
import { NumericTextBoxInput } from "./NumericTextBoxInput.tsx";
import type { NumericTextBoxProps } from "./NumericTextBoxProps.ts";
import styles from "./NumericTextBox.module.css";

/** Renders an Ant Design numeric input with shared form behavior. */
export function NumericTextBox(props: NumericTextBoxProps): React.JSX.Element
{
    const { description, label, name, nativeName, requiredMessage, rules, ...inputProps } = props;
    const control = <NumericTextBoxInput {...inputProps} clearClassName={styles.clear} {...(nativeName === undefined ? {} : { name: nativeName })} />;

    return (
        <FormField description={description} htmlFor={inputProps.id} label={label} name={name} requiredMessage={requiredMessage} rules={rules}>
            {control}
        </FormField>
    );
}
