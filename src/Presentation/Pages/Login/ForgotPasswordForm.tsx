import { ArrowLeftOutlined, MailOutlined, UserOutlined } from "@ant-design/icons";
import { Button, theme } from "antd";
import Input from "antd/es/input/Input";
import { useState, type FormEvent } from "react";
import type { LoginFeedback } from "@/Presentation/App/LoginMessage";
import { LoginPath, openPublicPage } from "@/Presentation/Routes/LoginLocation";

function validateIdentifier(identifier: string): string | undefined
{
    if (identifier.length === 0) return "Enter your user name, email, or mobile number.";
    if (identifier.length < 2) return "Enter at least 2 characters.";
    return identifier.length > 256 ? "User name cannot exceed 256 characters." : undefined;
}

export default function ForgotPasswordForm({ disabled, onFeedback }: {
    readonly disabled: boolean;
    readonly onFeedback: (feedback: LoginFeedback) => void;
}): React.JSX.Element
{
    const { token } = theme.useToken();
    const [ error, setError ] = useState<string>();

    function submitForm(event: FormEvent<HTMLFormElement>): void
    {
        event.preventDefault();
        if (disabled) return;
        const identifier = String(new FormData(event.currentTarget).get("Login_User") ?? "").trim();
        const validation = validateIdentifier(identifier);
        setError(validation);
        if (validation !== undefined)
        {
            document.getElementById("forgot-password-user")?.focus();
            return;
        }
        // TODO: send `identifier` to the password-reset endpoint once TESTAPI provides one.
        onFeedback({ kind: "info", message: "Password reset by email is not available yet. Please contact your administrator." });
    }

    return <form aria-label="Reset your password" noValidate onSubmit={submitForm}>
        <div style={{ display: "flex", flexDirection: "column", gap: token.paddingXS }}>
            <label htmlFor="forgot-password-user">{"User name, email, or mobile number"}</label>
            <Input
                allowClear
                aria-describedby={error ? "forgot-password-user-error" : undefined}
                aria-invalid={error ? true : undefined}
                autoComplete="username"
                autoFocus
                disabled={disabled}
                id="forgot-password-user"
                maxLength={256}
                name="Login_User"
                placeholder="Enter your login identifier"
                prefix={<UserOutlined aria-hidden="true" />}
                required
                status={error ? "error" : undefined}
                onChange={(): void => setError(undefined)}
            />
        </div>
        <div style={{ alignItems: "center", display: "flex", height: token.paddingLG, lineHeight: 1 }}>
            {error ? <small id="forgot-password-user-error" role="alert" style={{ color: token.colorError }}>{error}</small> : null}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: token.paddingXS }}>
            <Button block disabled={disabled} htmlType="submit" icon={<MailOutlined aria-hidden="true" />} size="large" type="primary">{"Send reset instructions"}</Button>
            <Button htmlType="button" icon={<ArrowLeftOutlined aria-hidden="true" />} type="link" onClick={(): void => openPublicPage(LoginPath)}>{"Back to sign in"}</Button>
        </div>
    </form>;
}
