import { lazy } from "react";

export const LoginRoute = lazy(() => import("@/Presentation/Pages/Login/LoginPage").then(({ LoginPage }) => ({ default: LoginPage })));
