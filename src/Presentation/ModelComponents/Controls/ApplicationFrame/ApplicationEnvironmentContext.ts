import { createContext, useContext } from "react";

/** Internal environment scope shared by the application frame and navigation. */
export const ApplicationEnvironmentContext = createContext<string | undefined>(undefined);

/** Reads the API-reported environment without owning transport or authentication. */
export function useApplicationEnvironment(): string | undefined
{
    return useContext(ApplicationEnvironmentContext);
}
