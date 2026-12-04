import { createContext, useContext } from "react";

/** Internal marker proving that default UI hooks are beneath `PlatformUiProvider`. */
export const PlatformUiContext = createContext(false);

/** Throws a clear configuration error when a default UI hook is used without its provider. */
export function usePlatformUiProvider(): void
{
    if (!useContext(PlatformUiContext))
    {
        throw new Error("Platform UI context is unavailable. Add PlatformUiProvider to the application root.");
    }
}
