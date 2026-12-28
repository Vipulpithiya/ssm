import { lazy, startTransition, Suspense, useCallback, useEffect, useState } from "react";
import { AuthenticationProvider } from "@/Application/Authentication/AuthenticationProvider";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { GlobalLoading } from "@/Presentation/App/GlobalLoading";
import type { LoginFeedback } from "@/Presentation/App/LoginMessage";
import { PageLoader } from "@/Presentation/ModelComponents/PageLoader/PageLoader";
import type { LoginTarget } from "@/Presentation/Pages/Login/LoginPage";
import { BasePath, isPublicLocation, LoginPath } from "./LoginLocation";
import { LoginRoute } from "./LoginRoute";

const RoutedApplication = lazy(() => import("./RoutedApplication"));

/** Loads the application router when a session needs it. */
export function AppRoutes({ onLoginFeedback }: { readonly onLoginFeedback: (feedback: LoginFeedback) => void }): React.JSX.Element
{
    const [ routed, setRouted ] = useState(() => !isPublicLocation() && authenticationTokenStorage.getToken() !== null);

    useEffect(() =>
    {
        if (!routed && !isPublicLocation()) window.history.replaceState(null, "", `${BasePath}${LoginPath}`);
    }, [ routed ]);

    const enterApplication = useCallback((target: LoginTarget): void =>
    {
        window.history.replaceState(null, "", `${BasePath}${target}`);
        startTransition(() => setRouted(true));
    }, []);

    return <>
        <Suspense fallback={routed ? <PageLoader /> : null}>
            {routed ? <RoutedApplication basename={BasePath || "/"} onLoginFeedback={onLoginFeedback} />
                : <AuthenticationProvider sessionLoadingMode="local">
                    <LoginRoute onFeedback={onLoginFeedback} onContinue={enterApplication} />
                </AuthenticationProvider>}
        </Suspense>
        {routed ? <GlobalLoading /> : null}
    </>;
}
