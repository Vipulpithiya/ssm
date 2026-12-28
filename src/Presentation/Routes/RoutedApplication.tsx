import { lazy, useCallback } from "react";
import { BrowserRouter, Navigate, Route, Routes, useMatch, useNavigate } from "react-router-dom";
import { AuthenticationProvider } from "@/Application/Authentication/AuthenticationProvider";
import { useAuthentication } from "@/Application/Authentication/UseAuthentication";
import type { LoginFeedback } from "@/Presentation/App/LoginMessage";
import type { LoginTarget } from "@/Presentation/Pages/Login/LoginPage";
import { ForgotPasswordPath, LoginPath } from "./LoginLocation";
import { LoginRoute } from "./LoginRoute";

const AuthenticatedRouteLayout = lazy(() => import("./AuthenticatedRouteLayout").then(({ AuthenticatedRouteLayout }) => ({ default: AuthenticatedRouteLayout })));
const FirstLoginChangePasswordPage = lazy(() => import("@/Presentation/Pages/Account/FirstLoginChangePasswordPage").then(({ FirstLoginChangePasswordPage }) => ({ default: FirstLoginChangePasswordPage })));

interface LoginFeedbackProps
{
    readonly onLoginFeedback: (feedback: LoginFeedback) => void;
}

function SessionRoutes({ onLoginFeedback, onLoginPage }: LoginFeedbackProps & { readonly onLoginPage: boolean }): React.JSX.Element
{
    const navigate = useNavigate();
    const signedOut = useAuthentication().status === "anonymous";
    const leaveLogin = useCallback((target: LoginTarget): void => { void navigate(target, { replace: true }); }, [ navigate ]);

    if (onLoginPage || signedOut)
    {
        return <>
            <LoginRoute onFeedback={onLoginFeedback} onContinue={leaveLogin} />
            {onLoginPage ? null : <Navigate replace to={LoginPath} />}
        </>;
    }
    return <Routes>
        <Route path="/first-login-change-password" element={<FirstLoginChangePasswordPage />} />
        <Route path="/*" element={<AuthenticatedRouteLayout />} />
    </Routes>;
}

function RoutedSession({ onLoginFeedback }: LoginFeedbackProps): React.JSX.Element
{
    const loginMatch = useMatch(LoginPath);
    const forgotPasswordMatch = useMatch(ForgotPasswordPath);
    const onLoginPage = loginMatch !== null || forgotPasswordMatch !== null;
    return <AuthenticationProvider sessionLoadingMode={onLoginPage ? "local" : undefined}>
        <SessionRoutes onLoginFeedback={onLoginFeedback} onLoginPage={onLoginPage} />
    </AuthenticationProvider>;
}

export default function RoutedApplication({ basename, onLoginFeedback }: LoginFeedbackProps & { readonly basename: string }): React.JSX.Element
{
    return <BrowserRouter basename={basename}>
        <RoutedSession onLoginFeedback={onLoginFeedback} />
    </BrowserRouter>;
}
