import type { BrandSettings, LoginPageSettings } from "@/Domain/Authentication/Index";

const StorageKey = "utclsdm.public.login-content.v2";
const CacheLifetimeMs = 5 * 60_000;

export interface CachedLoginPageContent
{
    readonly brand: BrandSettings;
    readonly page: LoginPageSettings;
    readonly storedAt: number;
}

function isRecord(value: unknown): value is Record<string, unknown>
{
    return typeof value === "object" && value !== null;
}

/** Session-scoped cache for public Login branding/images so refresh does not redownload large base64 payloads. */
class LoginPageContentCache
{
    public get(): CachedLoginPageContent | null
    {
        try
        {
            const raw = globalThis.sessionStorage?.getItem(StorageKey);
            if (!raw)
            {
                return null;
            }

            const parsed = JSON.parse(raw) as unknown;
            if (!isRecord(parsed)
                || typeof parsed["storedAt"] !== "number"
                || !isRecord(parsed["brand"])
                || !isRecord(parsed["page"])
                || Date.now() - parsed["storedAt"] > CacheLifetimeMs)
            {
                globalThis.sessionStorage?.removeItem(StorageKey);
                return null;
            }

            const leftImage = parsed["page"]["leftImage"];
            return {
                brand: parsed["brand"] as unknown as BrandSettings,
                page: { leftImage: typeof leftImage === "string" ? leftImage : null },
                storedAt: parsed["storedAt"],
            };
        }
        catch
        {
            return null;
        }
    }

    public set(brand: BrandSettings, page: LoginPageSettings): void
    {
        try
        {
            globalThis.sessionStorage?.setItem(StorageKey, JSON.stringify({ brand, page: { leftImage: page.leftImage }, storedAt: Date.now() }));
        }
        catch
        {
            // Public branding cache is a best-effort performance optimization only.
        }
    }
}

export const loginPageContentCache = new LoginPageContentCache();
