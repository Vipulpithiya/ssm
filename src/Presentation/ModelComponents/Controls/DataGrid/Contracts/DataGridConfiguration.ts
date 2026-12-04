/** Supported dataset-processing locations. */
export const DataGridProcessingModes = {
    Client: "client",
    Server: "server",
} as const;

/** Represents where filtering, sorting and pagination execute. */
export type DataGridProcessingMode = typeof DataGridProcessingModes[keyof typeof DataGridProcessingModes];

/** Supported grid search presentations. */
export const DataGridSearchModes = {
    Column: "column",
    Global: "global",
} as const;

/** Represents global or per-column text search. */
export type DataGridSearchMode = typeof DataGridSearchModes[keyof typeof DataGridSearchModes];

/** Checks an external value against supported search presentations. */
export function isDataGridSearchMode(value: unknown): value is DataGridSearchMode
{
    return value === DataGridSearchModes.Column || value === DataGridSearchModes.Global;
}

/** Supported fixed-height row densities. */
export const DataGridDensities = {
    Comfortable: "comfortable",
    Compact: "compact",
    Standard: "standard",
} as const;

/** Represents one fixed-height row density. */
export type DataGridDensity = typeof DataGridDensities[keyof typeof DataGridDensities];

/** Checks an external value against supported fixed-height densities. */
export function isDataGridDensity(value: unknown): value is DataGridDensity
{
    return value === DataGridDensities.Comfortable || value === DataGridDensities.Compact || value === DataGridDensities.Standard;
}

/** Configures performance-sensitive grid defaults. */
export interface DataGridConfiguration
{
    readonly density: DataGridDensity;

    readonly overscan: number;

    readonly processingMode: DataGridProcessingMode;

    readonly searchDelayMilliseconds: number;

    readonly searchMode: DataGridSearchMode;

    readonly stripedRows: boolean;

    readonly workerSearchThreshold: number;
}

/** Default grid settings tuned for responsive local and remote operation. */
export const DefaultDataGridConfiguration: DataGridConfiguration = {
    density: DataGridDensities.Standard,
    overscan: 6,
    processingMode: DataGridProcessingModes.Client,
    searchDelayMilliseconds: 150,
    searchMode: DataGridSearchModes.Global,
    stripedRows: false,
    workerSearchThreshold: 20_000,
};

/** Creates bounded configuration values from trusted application overrides. */
export function createDataGridConfiguration(overrides: Partial<DataGridConfiguration> = {}): DataGridConfiguration
{
    return {
        density: overrides.density ?? DefaultDataGridConfiguration.density,
        overscan: Math.max(1, Math.min(20, Math.trunc(overrides.overscan ?? DefaultDataGridConfiguration.overscan))),
        processingMode: overrides.processingMode ?? DefaultDataGridConfiguration.processingMode,
        searchDelayMilliseconds: Math.max(0, Math.trunc(overrides.searchDelayMilliseconds ?? DefaultDataGridConfiguration.searchDelayMilliseconds)),
        searchMode: overrides.searchMode ?? DefaultDataGridConfiguration.searchMode,
        stripedRows: overrides.stripedRows ?? DefaultDataGridConfiguration.stripedRows,
        workerSearchThreshold: Math.max(1_000, Math.trunc(overrides.workerSearchThreshold ?? DefaultDataGridConfiguration.workerSearchThreshold)),
    };
}

/** Stores versioned user-configurable grid presentation state. */
export interface DataGridPreferences
{
    /** Uses the compact list below the mobile breakpoint; absent saved values default to true. */
    readonly mobileList?: boolean;

    readonly columnOrder: readonly string[];

    readonly columnSizes: Readonly<Record<string, number>>;

    readonly columnVisibility: Readonly<Record<string, boolean>>;

    readonly density: DataGridDensity;

    readonly grouping?: readonly string[];

    readonly pinnedLeft: readonly string[];

    readonly pinnedRight: readonly string[];

    readonly searchMode: DataGridSearchMode;

    readonly stripedRows: boolean;

    readonly version: 1 | 2;
}

/** Creates empty version-two preferences from the active configuration. */
export function createDataGridPreferences(configuration: DataGridConfiguration): DataGridPreferences
{
    return {
        mobileList: true,
        columnOrder: [],
        columnSizes: {},
        columnVisibility: {},
        density: configuration.density,
        pinnedLeft: [],
        pinnedRight: [],
        searchMode: configuration.searchMode,
        stripedRows: configuration.stripedRows,
        grouping: [],
        version: 2,
    };
}
