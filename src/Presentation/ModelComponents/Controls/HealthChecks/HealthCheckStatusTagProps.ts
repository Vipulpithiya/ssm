import type { HealthCheckRowStatus } from "./HealthCheckValues.ts";

/** Supplies the status rendered by the health tag. */
export interface HealthCheckStatusTagProps
{
    readonly status: HealthCheckRowStatus;
}
