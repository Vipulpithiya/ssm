interface Coordinates
{
    readonly latitude: number;
    readonly longitude: number;
    readonly accuracy: number;
}

function normalizeAccuracy(value: number): number
{
    return Number.isFinite(value) && value >= 0 ? Number(Math.min(value, 999.999999).toFixed(6)) : 0;
}

function captureLocationAsync(): Promise<Coordinates | null>
{
    if (globalThis.navigator?.geolocation === undefined) return Promise.resolve(null);

    return new Promise((resolve): void =>
    {
        // A browser permission prompt can outlive the geolocation API's own timeout.
        const deadline = globalThis.setTimeout(() => complete(null), 2_000);
        const complete = (location: Coordinates | null): void =>
        {
            globalThis.clearTimeout(deadline);
            resolve(location);
        };
        try
        {
            globalThis.navigator.geolocation.getCurrentPosition(
                (position): void =>
                {
                    const { latitude, longitude, accuracy } = position.coords;
                    complete(Number.isFinite(latitude) && Math.abs(latitude) <= 90
                        && Number.isFinite(longitude) && Math.abs(longitude) <= 180
                        ? { latitude: Number(latitude.toFixed(6)), longitude: Number(longitude.toFixed(6)), accuracy: normalizeAccuracy(accuracy) }
                        : null);
                },
                (): void => complete(null),
                { enableHighAccuracy: false, maximumAge: 60_000, timeout: 2_000 },
            );
        }
        catch { complete(null); }
    });
}

async function reverseGeocodeAsync(coordinates: Coordinates): Promise<string | null>
{
    try
    {
        const query = new URLSearchParams({
            latitude: String(coordinates.latitude), longitude: String(coordinates.longitude), localityLanguage: "en",
        });
        const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?${query}`, {
            method: "GET", headers: { Accept: "application/json" }, credentials: "omit", referrerPolicy: "no-referrer",
            signal: AbortSignal.timeout(1_500),
        });
        if (!response.ok) return null;

        const data: unknown = await response.json();
        if (data === null || typeof data !== "object" || Array.isArray(data)) return null;
        const place = data as Record<string, unknown>;
        if (place["lookupSource"] === "ipGeolocation") return null;
        const parts = [ place["locality"], place["city"], place["principalSubdivision"], place["countryName"] ]
            .filter((part): part is string => typeof part === "string" && part.trim().length > 0)
            .map(part => part.trim());
        const location = [ ...new Set(parts) ].join(", ");
        if (location.length === 0 || location.length > 254) return null;
        for (let index = 0; index < location.length; index++)
        {
            const code = location.charCodeAt(index);
            if (code < 32 || code === 127) return null;
        }
        return location;
    }
    catch { return null; }
}

/** Resolve only a current, consented device location; failed lookups never discard GPS metadata. */
export async function getBrowserLoginLocationAsync(): Promise<Coordinates & { readonly location: string | null }>
{
    const coordinates = await captureLocationAsync();
    return coordinates === null
        ? { latitude: 0, longitude: 0, accuracy: 0, location: null }
        : { ...coordinates, location: await reverseGeocodeAsync(coordinates) };
}
