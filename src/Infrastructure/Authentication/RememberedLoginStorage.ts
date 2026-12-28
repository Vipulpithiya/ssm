const StorageKey = "utclsdm.login.remembered-user";

/** Remembers only the login identifier on this device. The password is never stored. */
export const rememberedLoginStorage = {
    get(): string
    {
        try { return globalThis.localStorage?.getItem(StorageKey)?.trim() ?? ""; }
        catch { return ""; }
    },
    set(user: string | null): void
    {
        try
        {
            if (user === null) globalThis.localStorage?.removeItem(StorageKey);
            else globalThis.localStorage?.setItem(StorageKey, user);
        }
        catch
        {
            // Remembering the identifier is optional; sign-in must work without browser storage.
        }
    },
};
