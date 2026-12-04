const StorageKey = "utclsdm.authentication.token";
const FirstLoginKey = "utclsdm.authentication.first-login-password";

type AuthenticationTokenListener = () => void;

// Cache identity only; UTCLSDMAPI remains responsible for validating the JWT.
function sessionIdentity(token: string | null): string | null
{
    try
    {
        const encoded = token?.split(".")[1];
        if (!encoded) return null;
        const payload = JSON.parse(atob(encoded.replaceAll("-", "+").replaceAll("_", "/"))) as Record<string, unknown>;
        const values = [ payload["Session_Login_ID"], payload["Session_Branch_Code"], payload["Session_Tenant_Code"] ];
        return values.every(value => /^(?:[1-9]\d*)$/u.test(String(value))) ? values.join(":") : null;
    }
    catch { return null; }
}

class TokenStorage
{
    readonly #listeners = new Set<AuthenticationTokenListener>();
    #revision = 0;
    #sessionRevision = 0;

    public constructor()
    {
        globalThis.addEventListener?.("storage", (event: StorageEvent): void =>
        {
            if (event.key === StorageKey || event.key === null)
            {
                const previous = sessionIdentity(event.oldValue);
                if (previous === null || previous !== sessionIdentity(event.newValue))
                {
                    this.#sessionRevision++;
                    globalThis.sessionStorage?.removeItem(FirstLoginKey);
                }
                this.#notify();
            }
        });
    }

    public getToken(): string | null
    {
        const token = globalThis.localStorage?.getItem(StorageKey)?.trim();
        return token ? token : null;
    }

    public getRevision = (): number => this.#revision;
    public getSessionRevision = (): number => this.#sessionRevision;

    public getFirstLoginRequired(): boolean
    {
        return this.getToken() !== null && globalThis.sessionStorage?.getItem(FirstLoginKey) === "1";
    }

    public setFirstLoginRequired(required: boolean): void
    {
        if (required)
        {
            globalThis.sessionStorage?.setItem(FirstLoginKey, "1");
        }
        else
        {
            globalThis.sessionStorage?.removeItem(FirstLoginKey);
        }
        this.#notify();
    }

    public subscribe = (listener: AuthenticationTokenListener): (() => void) =>
    {
        this.#listeners.add(listener);

        return (): void =>
        {
            this.#listeners.delete(listener);
        };
    };

    public setToken(token: string): void
    {
        this.#storeToken(token, false);
    }

    public renewToken(token: string): void
    {
        this.#storeToken(token, true);
    }

    #storeToken(token: string, renewal: boolean): void
    {
        const normalized = token.trim().replace(/^Bearer\s+/iu, "");
        if (normalized.length === 0)
        {
            this.clear();
            return;
        }

        const previous = this.getToken();
        if (previous === normalized)
        {
            return;
        }

        const oldIdentity = sessionIdentity(previous);
        const newIdentity = sessionIdentity(normalized);
        if (previous === null || (oldIdentity !== null && newIdentity !== null ? oldIdentity !== newIdentity : !renewal))
            this.#sessionRevision++;
        globalThis.localStorage?.setItem(StorageKey, normalized);
        this.#notify();
    }

    public clear(): void
    {
        globalThis.sessionStorage?.removeItem(FirstLoginKey);
        if (this.getToken() === null)
        {
            return;
        }

        globalThis.localStorage?.removeItem(StorageKey);
        this.#sessionRevision++;
        this.#notify();
    }

    #notify(): void
    {
        this.#revision += 1;
        for (const listener of this.#listeners)
        {
            listener();
        }
    }
}

/** Shared browser token storage used by the API client and authentication state. */
export const authenticationTokenStorage = new TokenStorage();
