import { isRecord } from "@citl/platform-core";
import { isThemeDensity, isThemeMode, type ThemeDensity, type ThemeMode } from "./ThemeMode.ts";

const ThemePreferenceVersion = 1;

/** Browser storage areas available to the optional preference adapter. */
export const BrowserThemeStorageAreas = {
    Local: "local",
    Session: "session",
} as const;

/** Represents the browser storage area selected by an application. */
export type BrowserThemeStorageArea = typeof BrowserThemeStorageAreas[keyof typeof BrowserThemeStorageAreas];

/** Represents versioned non-secret theme preferences. */
export interface ThemePreferences
{
    readonly mode: ThemeMode;

    readonly density: ThemeDensity;
}

/** Persists optional theme preferences without coupling the provider to browser storage. */
export interface ThemePreferenceStorage
{
    /** Reads guarded preferences or returns `null` when unavailable. */
    read(): ThemePreferences | null;

    /** Writes the current non-secret preferences. */
    write(preferences: ThemePreferences): void;
}

interface PersistedThemePreferences extends ThemePreferences
{
    readonly version: number;
}

function isPersistedThemePreferences(value: unknown): value is PersistedThemePreferences
{
    return isRecord(value) && value["version"] === ThemePreferenceVersion && isThemeMode(value["mode"]) && isThemeDensity(value["density"]);
}

function validateStorageKey(storageKey: string): string
{
    if (storageKey.trim().length === 0
        || storageKey.includes("\r")
        || storageKey.includes("\n"))
    {
        throw new TypeError("Theme preference storage key is invalid.");
    }

    return storageKey;
}

function getBrowserStorage(area: BrowserThemeStorageArea): Storage | null
{
    if (typeof window === "undefined")
    {
        return null;
    }

    return area === BrowserThemeStorageAreas.Session ? window.sessionStorage : window.localStorage;
}

/** Creates a failure-tolerant versioned browser-storage adapter using application-supplied parameters. */
export function createBrowserThemePreferenceStorage(storageKey: string, area: BrowserThemeStorageArea = BrowserThemeStorageAreas.Local): ThemePreferenceStorage
{
    const key = validateStorageKey(storageKey);

    return {
        read: (): ThemePreferences | null =>
        {
            const storage = getBrowserStorage(area);
            if (storage === null)
            {
                return null;
            }

            try
            {
                const text = storage.getItem(key);
                if (text === null)
                {
                    return null;
                }

                const value: unknown = JSON.parse(text);

                return isPersistedThemePreferences(value) ? { mode: value.mode, density: value.density } : null;
            }
            catch
            {
                return null;
            }
        },
        write: (preferences: ThemePreferences): void =>
        {
            const storage = getBrowserStorage(area);
            if (storage === null)
            {
                return;
            }

            try
            {
                storage.setItem(key, JSON.stringify({
                    density: preferences.density,
                    mode: preferences.mode,
                    version: ThemePreferenceVersion,
                } satisfies PersistedThemePreferences));
            }
            catch
            {
                return;
            }
        },
    };
}
