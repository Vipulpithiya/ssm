import { isRecord } from "#platform/shared/Runtime/IsRecord.ts";
import { createDataGridPreferences, isDataGridDensity, isDataGridSearchMode, type DataGridConfiguration, type DataGridPreferences } from "#platform/controls/DataGrid/Contracts/DataGridConfiguration.ts";

const MinimumColumnWidth = 44;

/** Browser storage areas available to the optional grid adapter. */
export const BrowserDataGridStorageAreas = {
    Local: "local",
    Session: "session",
} as const;

/** Represents the browser storage area selected by an application. */
export type BrowserDataGridStorageArea = typeof BrowserDataGridStorageAreas[keyof typeof BrowserDataGridStorageAreas];

/** Stores non-secret versioned grid presentation preferences. */
export interface DataGridPreferenceStorage
{
    /** Reads untrusted persisted data or returns `null` when unavailable. */
    read(): unknown;

    /** Writes guarded version-one preferences. */
    write(preferences: DataGridPreferences): void;
}

function knownStrings(value: unknown, knownColumnIds: ReadonlySet<string>): string[]
{
    if (!Array.isArray(value))
    {
        return [];
    }
    const result = new Set<string>();
    for (const entry of value)
    {
        if (typeof entry === "string" && knownColumnIds.has(entry))
        {
            result.add(entry);
        }
    }

    return [ ...result ];
}

function completeColumnOrder(value: unknown, columnIds: readonly string[], knownColumnIds: ReadonlySet<string>): string[]
{
    const result = knownStrings(value, knownColumnIds);
    const included = new Set(result);
    for (const columnId of columnIds)
    {
        if (!included.has(columnId))
        {
            result.push(columnId);
        }
    }

    return result;
}

function columnSizes(value: unknown, knownColumnIds: ReadonlySet<string>): Readonly<Record<string, number>>
{
    if (!isRecord(value))
    {
        return {};
    }
    const result: Record<string, number> = {};
    for (const [ columnId, width ] of Object.entries(value))
    {
        if (knownColumnIds.has(columnId) && typeof width === "number" && Number.isFinite(width))
        {
            result[columnId] = Math.max(MinimumColumnWidth, Math.trunc(width));
        }
    }

    return result;
}

function columnVisibility(value: unknown, columnIds: readonly string[], knownColumnIds: ReadonlySet<string>): Readonly<Record<string, boolean>>
{
    if (!isRecord(value))
    {
        return {};
    }
    const result: Record<string, boolean> = {};
    for (const [ columnId, visible ] of Object.entries(value))
    {
        if (knownColumnIds.has(columnId) && typeof visible === "boolean")
        {
            result[columnId] = visible;
        }
    }

    return columnIds.length > 0 && columnIds.every((columnId) => result[columnId] === false) ? {} : result;
}

/** Guards persisted settings, removes unknown columns and restores safe defaults. */
export function sanitizeDataGridPreferences(value: unknown, columnIds: readonly string[], configuration: DataGridConfiguration, definitionDefaults?: DataGridPreferences): DataGridPreferences
{
    const defaults = definitionDefaults ?? createDataGridPreferences(configuration);
    const knownColumnIds = new Set(columnIds);
    if (!isRecord(value) || value["version"] !== 1 && value["version"] !== 2)
    {
        return { ...defaults, columnOrder: [ ...columnIds ] };
    }
    const visibility = { ...defaults.columnVisibility, ...columnVisibility(value["columnVisibility"], columnIds, knownColumnIds) };
    const savedIds = new Set(knownStrings(value["columnOrder"], knownColumnIds));
    const newLeft = defaults.pinnedLeft.filter((id) => !savedIds.has(id));
    const newRight = defaults.pinnedRight.filter((id) => !savedIds.has(id));
    const pinnedStart = [ ...knownStrings(value["pinnedLeft"], knownColumnIds), ...newLeft ];
    const pinnedStartIds = new Set(pinnedStart);
    const pinnedEnd = [ ...knownStrings(value["pinnedRight"], knownColumnIds), ...newRight ].filter((columnId) => !pinnedStartIds.has(columnId));

    return {
        columnOrder: completeColumnOrder(value["columnOrder"], columnIds, knownColumnIds),
        columnSizes: columnSizes(value["columnSizes"], knownColumnIds),
        columnVisibility: visibility,
        density: isDataGridDensity(value["density"]) ? value["density"] : defaults.density,
        mobileList: typeof value["mobileList"] === "boolean" ? value["mobileList"] : defaults.mobileList ?? true,
        pinnedLeft: pinnedStart,
        pinnedRight: pinnedEnd,
        searchMode: isDataGridSearchMode(value["searchMode"]) ? value["searchMode"] : defaults.searchMode,
        stripedRows: typeof value["stripedRows"] === "boolean" ? value["stripedRows"] : defaults.stripedRows,
        grouping: value["version"] === 2 ? knownStrings(value["grouping"], knownColumnIds) : defaults.grouping ?? [],
        version: 2,
    };
}

function validateStorageKey(storageKey: string): string
{
    if (storageKey.trim().length === 0 || storageKey.includes("\r") || storageKey.includes("\n"))
    {
        throw new TypeError("Grid preference storage key is invalid.");
    }

    return storageKey;
}

function browserStorage(area: BrowserDataGridStorageArea): Storage | null
{
    if (typeof window === "undefined")
    {
        return null;
    }

    return area === BrowserDataGridStorageAreas.Session ? window.sessionStorage : window.localStorage;
}

/** Creates a failure-tolerant browser adapter using an application-owned key. */
export function createBrowserDataGridPreferenceStorage(storageKey: string, area: BrowserDataGridStorageArea = BrowserDataGridStorageAreas.Local): DataGridPreferenceStorage
{
    const key = validateStorageKey(storageKey);

    return {
        read: (): unknown =>
        {
            try
            {
                const storage = browserStorage(area);
                if (storage === null)
                {
                    return null;
                }
                const text = storage.getItem(key);
                if (text === null)
                {
                    return null;
                }
                const value: unknown = JSON.parse(text);

                return value;
            }
            catch
            {
                return null;
            }
        },
        write: (preferences): void =>
        {
            try
            {
                browserStorage(area)?.setItem(key, JSON.stringify(preferences));
            }
            catch
            {
                return;
            }
        },
    };
}
