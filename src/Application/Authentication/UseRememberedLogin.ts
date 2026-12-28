import { useState } from "react";
import { rememberedLoginStorage } from "@/Infrastructure/Authentication/RememberedLoginStorage";

/** Reads the identifier remembered on this device once, and updates it after a successful sign-in. */
export function useRememberedLogin(): readonly [ user: string, remember: (user: string | null) => void ]
{
    const [ user ] = useState(rememberedLoginStorage.get);
    return [ user, rememberedLoginStorage.set ];
}
