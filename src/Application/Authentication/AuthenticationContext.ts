import { createContext } from "react";
import type { AuthenticationSession } from "@/Domain/Authentication/Index";

export type AuthenticationStatus = "loading" | "anonymous" | "authenticated" | "error";

export interface AuthenticationContextValue
{
    readonly error: Error | null;
    readonly initializeAsync: () => Promise<AuthenticationSession | null>;
    readonly logout: () => void;
    readonly reloadAsync: () => Promise<AuthenticationSession | null>;
    readonly session: AuthenticationSession | null;
    readonly status: AuthenticationStatus;
    readonly passwordChangeRequired: boolean;
}

export const AuthenticationContext = createContext<AuthenticationContextValue | null>(null);
