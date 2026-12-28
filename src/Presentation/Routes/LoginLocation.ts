import { useSyncExternalStore } from "react";

export const BasePath = import.meta.env.BASE_URL.replace(/\/+$/u, "");
export const LoginPath = "/login";
export const ForgotPasswordPath = "/ForgotPassword";

function isLocation(path: string): boolean
{
    return window.location.pathname.replace(/\/+$/u, "").toLowerCase() === `${BasePath}${path}`.toLowerCase();
}

const isForgotPasswordLocation = (): boolean => isLocation(ForgotPasswordPath);

/** Login and Forgot Password share the public authentication screen. */
export function isPublicLocation(): boolean
{
    return isLocation(LoginPath) || isForgotPasswordLocation();
}

function subscribe(listener: () => void): () => void
{
    window.addEventListener("popstate", listener);
    return () => window.removeEventListener("popstate", listener);
}

export function useForgotPasswordLocation(): boolean
{
    return useSyncExternalStore(subscribe, isForgotPasswordLocation);
}

/** Switches public pages with or without the application router, which also listens for popstate. */
export function openPublicPage(path: typeof LoginPath | typeof ForgotPasswordPath): void
{
    window.history.pushState(null, "", `${BasePath}${path}`);
    window.dispatchEvent(new PopStateEvent("popstate"));
}
