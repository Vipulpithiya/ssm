import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuthentication } from "@/Application/Authentication/Index";
import { Button, Message, PageLoader } from "@/Presentation/ModelComponents/AppControls";

export interface ProtectedRouteProps
{
    readonly children: ReactNode;
}

/** Allows only a successfully initialized UTCLSDMAPI session into protected application routes. */
export function ProtectedRoute({ children }: ProtectedRouteProps): React.JSX.Element
{
    const authentication = useAuthentication();
    if (authentication.passwordChangeRequired)
    {
        return <Navigate replace to="/first-login-change-password" />;
    }
    if (authentication.status === "loading")
    {
        return <PageLoader label="Loading session" />;
    }
    if (authentication.status === "anonymous")
    {
        return <Navigate replace to="/login" />;
    }
    if (authentication.status === "error")
    {
        return (
            <main className="app-startup">
                <section className="app-startup__card">
                    <h1>{"Session unavailable"}</h1>
                    <Message severity="error">{authentication.error?.message ?? "Your session could not be restored."}</Message>
                    <div className="app-startup__form">
                        <Button onClick={(): void =>
                        {
                            authentication.reloadAsync().catch((): undefined => undefined);
                        }}>{"Try again"}</Button>
                        <Button variant="outlined" onClick={authentication.logout}>{"Return to sign in"}</Button>
                    </div>
                </section>
            </main>
        );
    }

    return <>{children}</>;
}
