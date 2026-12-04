import type { HealthCheckRow } from "./HealthCheckRows.ts";

/** Supplies the grouped check rows to display. */
export interface HealthCheckTableProps
{
    readonly rows: readonly HealthCheckRow[];
}
