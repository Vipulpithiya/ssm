import { useNavigate } from "react-router-dom";
import { PasswordChangeForm } from "./PasswordChangeForm";
import { PasswordChangeHeading } from "./PasswordChangeHeading";
import "./AccountPage.css";

export function ChangePasswordPage(): React.JSX.Element
{
    const navigate = useNavigate();
    return (
        <section className="account-page account-page--password">
            <div className="account-page__first-login-card account-page__password-surface">
                <PasswordChangeHeading title="Change Password" description="Use a strong password that you do not use anywhere else." />
                <div className="account-page__first-login-form account-page__first-login-form--standalone">
                    <PasswordChangeForm onCancel={(): void => { void navigate("/profile"); }} />
                </div>
            </div>
        </section>
    );
}
