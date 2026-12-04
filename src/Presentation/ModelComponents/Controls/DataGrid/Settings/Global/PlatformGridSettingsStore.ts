import { DefaultPlatformGridSettings, type PlatformGridSettings } from "./PlatformGridSettings.ts";

function readSettings(key: string | undefined): PlatformGridSettings
{
    if (key === undefined || typeof window === "undefined")
    {
        return DefaultPlatformGridSettings;
    }
    try
    {
        const text = window.localStorage.getItem(key);
        if (text === null || text.length > 1024)
        {
            return DefaultPlatformGridSettings;
        }
        const value: unknown = JSON.parse(text);
        if (typeof value !== "object" || value === null || Array.isArray(value)
            || !("version" in value) || value.version !== 1
            || !("density" in value) || (value.density !== "compact" && value.density !== "standard" && value.density !== "comfortable")
            || !("searchMode" in value) || (value.searchMode !== "global" && value.searchMode !== "column")
            || !("stripedRows" in value) || typeof value.stripedRows !== "boolean")
        {
            return DefaultPlatformGridSettings;
        }

        return Object.freeze({ density: value.density, searchMode: value.searchMode, stripedRows: value.stripedRows });
    }
    catch
    {
        return DefaultPlatformGridSettings;
    }
}

/** Owns one provider's small external store without importing table or rendering dependencies. */
export class PlatformGridSettingsStore
{
    readonly #storageKey: string | undefined;

    readonly #listeners = new Set<() => void>();

    #settings: PlatformGridSettings;

    /** Loads an optional application-owned browser key without requiring storage availability. */
    public constructor(storageKey?: string)
    {
        if (storageKey !== undefined && (storageKey.trim().length === 0 || storageKey.length > 256 || Array.from(storageKey).some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)))
        {
            throw new TypeError("The shared grid settings storage key is invalid.");
        }
        this.#storageKey = storageKey;
        this.#settings = readSettings(storageKey);
    }

    /** Gets a stable immutable snapshot for React's external-store subscription. */
    public readonly getSnapshot = (): PlatformGridSettings => this.#settings;

    /** Subscribes to same-provider changes without sharing state with other providers. */
    public readonly subscribe = (listener: () => void): (() => void) =>
    {
        this.#listeners.add(listener);

        return (): void =>
        {
            this.#listeners.delete(listener);
        };
    };

    /** Registers a mode observer and initializes it before subsequent user-driven changes. */
    public watchSearchMode(listener: (mode: PlatformGridSettings["searchMode"]) => void): () => void
    {
        let lastNotifiedMode: PlatformGridSettings["searchMode"] | undefined;
        const notify = (): void =>
        {
            const mode = this.#settings.searchMode;
            if (mode !== lastNotifiedMode)
            {
                lastNotifiedMode = mode;

                listener(mode);
            }
        };
        const unsubscribe = this.subscribe(notify);
        notify();

        return unsubscribe;
    }

    /** Updates only shared presentation settings and persists them when a key was supplied. */
    public update(settings: PlatformGridSettings): void
    {
        if (settings.density === this.#settings.density && settings.searchMode === this.#settings.searchMode && settings.stripedRows === this.#settings.stripedRows)
        {
            return;
        }
        this.#settings = Object.freeze({ density: settings.density, searchMode: settings.searchMode, stripedRows: settings.stripedRows });
        try
        {
            if (this.#storageKey !== undefined && typeof window !== "undefined")
            {
                window.localStorage.setItem(this.#storageKey, JSON.stringify({ version: 1, ...this.#settings }));
            }
        }
        catch
        {
            // Browser persistence failure must not prevent in-memory synchronization.
        }
        for (const listener of this.#listeners)
        {
            listener();
        }
    }
}
