import type { ApplicationFooterProps } from "./ApplicationFooterProps.ts";

/** Supplies safe metadata and its current loading state to the release panel. */
export interface ApplicationFooterDetailsProps extends Pick<ApplicationFooterProps, "errorMessage" | "information" | "isConfigured" | "isError" | "isLoading" | "onRetry">
{
    /** Backend-derived version label or unavailable placeholder. */
    readonly versionLabel: string;
}
