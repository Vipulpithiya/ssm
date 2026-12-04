import type { HealthCheckConnectionStates } from "./HealthCheckConnectionStates.ts";
import type { HealthCheckRead } from "./HealthCheckSummaryProps.ts";

/** Combines authorized health reads and a refresh action for the dashboard. */
export interface HealthChecksDashboardProps
{
    readonly application: HealthCheckRead;

    readonly company?: HealthCheckRead | undefined;

    readonly connections?: HealthCheckConnectionStates | undefined;

    readonly onRefresh: () => Promise<unknown>;
}
