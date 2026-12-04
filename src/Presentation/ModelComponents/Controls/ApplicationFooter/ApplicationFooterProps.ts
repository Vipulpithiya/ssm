import type { ApplicationBackendInformation } from "./ApplicationBackendInformation.ts";

/** Data and actions supplied to the shared footer by a profile adapter. */
export interface ApplicationFooterProps
{
    /** Trusted application fallback name. */
    readonly applicationName: string;

    /** Full publisher identity. */
    readonly publisherName?: string;

    /** Compact publisher identity. */
    readonly publisherShortName?: string;

    /** Last successfully loaded authenticated backend details. */
    readonly information?: ApplicationBackendInformation;

    /** Unchanged loader failure message. */
    readonly errorMessage?: string;

    /** Whether the owning profile configured a backend loader. */
    readonly isConfigured: boolean;

    /** Whether the latest metadata request failed. */
    readonly isError: boolean;

    /** Whether metadata is loading or refreshing. */
    readonly isLoading: boolean;

    /** Refreshes backend metadata. */
    readonly onRetry: () => void;

    /** Lets the owning profile refresh stale metadata when the panel opens. */
    readonly onOpenDetails: () => void;
}
