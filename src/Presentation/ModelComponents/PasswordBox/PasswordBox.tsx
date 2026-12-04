import { InputField, type TextBoxProps } from "../TextBox/TextBox";

export interface PasswordBoxProps extends TextBoxProps
{
    readonly showVisibilityToggle?: boolean;
}

export function PasswordBox(props: PasswordBoxProps): React.JSX.Element
{
    return <InputField {...props} type="password" />;
}
