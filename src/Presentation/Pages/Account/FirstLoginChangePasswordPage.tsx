import { App as AntApp } from "antd";
import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuthentication } from "@/Application/Authentication/Index";
import { Button } from "@/Presentation/ModelComponents/Button/Button";
import { OperationDialogHost } from "@/Presentation/ModelComponents/OperationDialog/OperationDialog";
import { AntDesignProvider } from "@/Presentation/Theme/AntDesignProvider";
import { PasswordChangeForm } from "./PasswordChangeForm";
import { PasswordChangeHeading } from "./PasswordChangeHeading";
import "./AccountPage.css";

/** Initial password change is accessible with the first-login JWT, before full session initialization. */
function FirstLoginChangePasswordScreen(): React.JSX.Element
{
    const authentication = useAuthentication();
    const [ completed, setCompleted ] = useState(false);

    if (authentication.status === "anonymous")
    {
        return <Navigate replace to="/login" />;
    }
    if (!authentication.passwordChangeRequired && authentication.status === "authenticated" && authentication.session?.passwordChangedAt !== null)
    {
        return <Navigate replace to="/" />;
    }

    return (
        <main className="account-page__first-login-layout">
            <section className="account-page__first-login-card">
                <PasswordChangeHeading title="First Login – Change Password"
                    description="For security reasons, you must change your password before accessing the application." />
                {!completed ? <div className="account-page__first-login-form"><PasswordChangeForm firstLogin onSuccess={(): void => setCompleted(true)} /></div> : null}
                <div className="account-page__first-login-footer"><Button variant="text" onClick={authentication.logout}>{"Return to sign in"}</Button></div>
            </section>
        </main>
    );
}

export function FirstLoginChangePasswordPage(): React.JSX.Element
{
    return (
        <AntDesignProvider>
            <AntApp>
                <OperationDialogHost />
                <FirstLoginChangePasswordScreen />
            </AntApp>
        </AntDesignProvider>
    );
}
