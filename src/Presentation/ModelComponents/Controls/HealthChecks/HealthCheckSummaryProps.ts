import type { HealthCheckResult } from "@citl/platform-core";

/** View of an authorized health query used by the shared dashboard. */
export interface HealthCheckRead
{
    readonly data: HealthCheckResult | undefined;

    readonly error: Error | null;

    readonly isPending: boolean;
}

/** Names and presents a health snapshot. */
export interface HealthCheckSummaryProps
{
    readonly title: string;

    readonly read: HealthCheckRead;
}
