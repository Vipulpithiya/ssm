import { LockOutlined } from "@ant-design/icons";

export function PasswordChangeHeading({ title, description }: { readonly title: string; readonly description: string }): React.JSX.Element
{
    return (
        <header className="account-page__first-login-header">
            <span className="account-page__lock-mark" aria-hidden="true"><LockOutlined /></span>
            <div className="account-page__intro-content">
                <h1>{title}</h1>
                <h2>Set Your New Password</h2>
                <p>{description}</p>
            </div>
        </header>
    );
}
