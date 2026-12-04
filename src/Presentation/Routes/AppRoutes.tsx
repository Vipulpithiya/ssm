import { lazy, startTransition, Suspense, useCallback, useEffect, useState } from "react";
import { AuthenticationProvider } from "@/Application/Authentication/AuthenticationProvider";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { GlobalLoading } from "@/Presentation/App/GlobalLoading";
import type { LoginFeedback } from "@/Presentation/App/LoginMessage";
import { PageLoader } from "@/Presentation/ModelComponents/PageLoader/PageLoader";
import type { LoginTarget } from "@/Presentation/Pages/Login/LoginPage";
import { LoginRoute } from "./LoginRoute";

const RoutedApplication = lazy(() => import("./RoutedApplication"));
const basePath = import.meta.env.BASE_URL.replace(/\/+$/u, "");
const loginPath = `${basePath}/login`;

function isLoginLocation(): boolean
{
    return window.location.pathname.replace(/\/+$/u, "").toLowerCase() === loginPath.toLowerCase();
}

/** Loads the application router when a session needs it. */
export function AppRoutes({ onLoginFeedback }: { readonly onLoginFeedback: (feedback: LoginFeedback) => void }): React.JSX.Element
{
    const [ routed, setRouted ] = useState(() => !isLoginLocation() && authenticationTokenStorage.getToken() !== null);

    useEffect(() =>
    {
        if (!routed && !isLoginLocation()) window.history.replaceState(null, "", loginPath);
    }, [ routed ]);

    const enterApplication = useCallback((target: LoginTarget): void =>
    {
        window.history.replaceState(null, "", `${basePath}${target}`);
        startTransition(() => setRouted(true));
    }, []);

    return <>
        <Suspense fallback={routed ? <PageLoader /> : null}>
            {routed ? <RoutedApplication basename={basePath || "/"} onLoginFeedback={onLoginFeedback} />
                : <AuthenticationProvider sessionLoadingMode="local">
                    <LoginRoute onFeedback={onLoginFeedback} onContinue={enterApplication} />
                </AuthenticationProvider>}
        </Suspense>
        {routed ? <GlobalLoading /> : null}
    </>;
}
