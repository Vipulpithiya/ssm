import { afterEach, beforeEach, expect, it, vi } from "vitest";

let coordinates: { latitude: number; longitude: number; accuracy: number } | null;
let place: unknown;
let providerStatus: number;
const request = vi.fn();

beforeEach(() => {
    vi.resetModules();
    coordinates = { latitude: 17.3851234, longitude: 78.4867123, accuracy: 12.5 };
    place = { locality: "Hyderabad", city: "Hyderabad", principalSubdivision: "Telangana", countryName: "India" };
    providerStatus = 200;
    request.mockReset().mockImplementation(async (url: string) => new Response(JSON.stringify(
        url.startsWith("https://api.ipify.org") ? { ip: "203.0.113.10" } : place,
    ), { status: url.startsWith("https://api.ipify.org") ? 200 : providerStatus }));
    vi.stubGlobal("fetch", request);
    vi.stubGlobal("navigator", { userAgent: "Test browser", geolocation: {
        getCurrentPosition: (success: PositionCallback, failure: PositionErrorCallback) => {
            if (coordinates) success({ coords: coordinates } as GeolocationPosition);
            else failure({ code: 1 } as GeolocationPositionError);
        },
    } });
});

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });

async function capture() {
    const { getBrowserLoginContextAsync } = await import("@/Infrastructure/Authentication/BrowserLoginContext");
    return getBrowserLoginContextAsync();
}

it("resolves one consented GPS fix and preserves the original accuracy", async () => {
    expect(await capture()).toMatchObject({
        latitude: 17.385123, longitude: 78.486712, accuracy: 12.5,
        location: "Hyderabad, Telangana, India", ipAddress: "203.0.113.10",
    });
    const lookup = request.mock.calls.find(([url]) => String(url).startsWith("https://api.bigdatacloud.net/"))!;
    const url = new URL(String(lookup[0]));
    expect(Object.fromEntries(url.searchParams)).toEqual({ latitude: "17.385123", longitude: "78.486712", localityLanguage: "en" });
    expect(lookup[1]).toMatchObject({ credentials: "omit", referrerPolicy: "no-referrer", signal: expect.any(AbortSignal) });
    expect(request.mock.calls).toHaveLength(2);
});

it("skips reverse geocoding when permission is denied", async () => {
    coordinates = null;
    expect(await capture()).toMatchObject({ latitude: 0, longitude: 0, location: null });
    expect(request.mock.calls).toHaveLength(1);
});

it("distinguishes a genuine GPS fix at zero coordinates from unavailable GPS", async () => {
    coordinates = { latitude: 0, longitude: 0, accuracy: 8 };
    expect(await capture()).toMatchObject({ latitude: 0, longitude: 0, location: "Hyderabad, Telangana, India" });
    expect(request.mock.calls).toHaveLength(2);
});

it.each([ [NaN, 78], [17, Infinity], [91, 78], [17, 181] ])("does not forward invalid coordinates %s, %s", async (latitude, longitude) => {
    coordinates = { latitude, longitude, accuracy: 1 };
    expect(await capture()).toMatchObject({ latitude: 0, longitude: 0, location: null });
    expect(request.mock.calls).toHaveLength(1);
});

it("keeps GPS metadata when BigDataCloud fails", async () => {
    providerStatus = 503;
    expect(await capture()).toMatchObject({ latitude: 17.385123, longitude: 78.486712, accuracy: 12.5, location: null });
});

it.each([ null, {}, { city: 42 }, { city: "x".repeat(255) }, { city: "Hyderabad", lookupSource: "ipGeolocation" } ])(
    "does not invent, truncate or substitute an unusable location", async (response) => {
        place = response;
        expect((await capture()).location).toBeNull();
    },
);

it("bounds the provider request without dropping a successful GPS fix", async () => {
    vi.useFakeTimers();
    vi.spyOn(AbortSignal, "timeout").mockImplementation(milliseconds => {
        const controller = new AbortController();
        setTimeout(() => controller.abort(), milliseconds);
        return controller.signal;
    });
    request.mockImplementation((url: string, options: RequestInit) => url.startsWith("https://api.ipify.org")
        ? Promise.resolve(new Response(JSON.stringify({ ip: "203.0.113.10" })))
        : new Promise((_resolve, reject) => options.signal!.addEventListener("abort", () => reject(new Error("Timed out")))));
    const pending = capture();
    await vi.dynamicImportSettled();
    await vi.advanceTimersByTimeAsync(1_600);
    expect(await pending).toMatchObject({ accuracy: 12.5, latitude: 17.385123, location: null });
});

it("does not block login when the optional location chunk cannot load", async () => {
    vi.doMock("@/Infrastructure/Authentication/BrowserLoginLocation", () => { throw new Error("Chunk unavailable"); });
    try {
        expect(await capture()).toMatchObject({ latitude: 0, longitude: 0, location: null, ipAddress: "203.0.113.10" });
    } finally { vi.doUnmock("@/Infrastructure/Authentication/BrowserLoginLocation"); }
});
