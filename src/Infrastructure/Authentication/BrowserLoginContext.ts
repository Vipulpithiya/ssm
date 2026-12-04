export interface BrowserLoginContext
{
    readonly latitude: number;
    readonly longitude: number;
    readonly accuracy: number;
    readonly location: string | null;
    readonly ipAddress: string;
    readonly device: string;
}

interface IpAddressResponse
{
    readonly ip?: unknown;
}

let cachedIpAddress: string | null = null;
let ipAddressRequest: Promise<string> | null = null;

function isValidIpAddress(value: unknown): value is string
{
    return typeof value === "string"
        && value.trim().length > 0
        && value.trim().length <= 64
        && !/[\r\n]/u.test(value);
}

async function fetchIpAddressAsync(url: string): Promise<string | null>
{
    try
    {
        const response = await fetch(url, {
            headers: { Accept: "application/json" },
            method: "GET",
            signal: AbortSignal.timeout(2_500),
        });
        if (!response.ok)
        {
            return null;
        }

        const data = await response.json() as IpAddressResponse;
        return isValidIpAddress(data.ip) ? data.ip.trim() : null;
    }
    catch
    {
        return null;
    }
}

/** Starts public-IP discovery early so the eventual Login submit does not pay the full lookup latency. */
export function prewarmBrowserLoginContext(): void
{
    getIpAddressAsync().catch((): undefined => undefined);
}

async function getIpAddressAsync(): Promise<string>
{
    if (cachedIpAddress !== null)
    {
        return cachedIpAddress;
    }
    if (ipAddressRequest !== null)
    {
        return ipAddressRequest;
    }

    ipAddressRequest = (async (): Promise<string> =>
    {
        const ipv4 = await fetchIpAddressAsync("https://api.ipify.org?format=json");
        const ipAddress = ipv4 ?? await fetchIpAddressAsync("https://api64.ipify.org?format=json");
        if (ipAddress === null)
        {
            throw new Error("Your public IP address could not be determined. Check your connection and try again.");
        }

        cachedIpAddress = ipAddress;
        return ipAddress;
    })();

    try
    {
        return await ipAddressRequest;
    }
    finally
    {
        ipAddressRequest = null;
    }
}

/** Captures the browser metadata required by the current UTCLSDMAPI login contract. */
export async function getBrowserLoginContextAsync(): Promise<BrowserLoginContext>
{
    const [ location, ipAddress ] = await Promise.all([
        import("./BrowserLoginLocation").then(module => module.getBrowserLoginLocationAsync())
            .catch(() => ({ latitude: 0, longitude: 0, accuracy: 0, location: null })),
        getIpAddressAsync(),
    ]);
    const device = globalThis.navigator?.userAgent?.trim().slice(0, 256) || "Browser";

    return {
        ...location,
        device,
        ipAddress,
    };
}
