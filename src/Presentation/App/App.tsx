import { lazy, Suspense, useState } from "react";
import { AppRoutes } from "@/Presentation/Routes/AppRoutes";
import { ThemeProvider } from "@/Presentation/Theme/Index";
import type { LoginFeedback } from "./LoginMessage";

const LoginMessage = lazy(() => import("./LoginMessage"));

/** Hosts browser routing for the UTCLSDM application. */
export function App(): React.JSX.Element
{
    const [ loginFeedback, setLoginFeedback ] = useState<LoginFeedback | null>(null);

    return (
        <ThemeProvider>
            <AppRoutes onLoginFeedback={setLoginFeedback} />
            {loginFeedback === null ? null : <Suspense fallback={null}><LoginMessage feedback={loginFeedback} /></Suspense>}
        </ThemeProvider>
    );
}
