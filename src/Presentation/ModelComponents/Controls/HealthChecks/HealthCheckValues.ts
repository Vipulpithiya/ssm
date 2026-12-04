import type { HealthCheckStatus } from "@citl/platform-core";
import { formatMasterCalendar } from "#platform/controls/DataGrid/Formatting/DataGridValueFormatter.ts";
import type { HealthCheckConnectionStatus } from "./HealthCheckConnectionStates.ts";

/** Health and browser connection states share the status column. */
export type HealthCheckRowStatus = HealthCheckStatus | HealthCheckConnectionStatus;

/** Display values for the observed statuses. */
export const HealthCheckStatusPresentation = {
    Healthy: { label: "Healthy", color: "success" },
    Degraded: { label: "Degraded", color: "warning" },
    Unhealthy: { label: "Unhealthy", color: "error" },
    Unknown: { label: "Unknown", color: "default" },
    NotConfigured: { label: "Not configured", color: "default" },
    connecting: { label: "Connecting", color: "processing" },
    connected: { label: "Connected", color: "success" },
    reconnecting: { label: "Reconnecting", color: "warning" },
    disconnected: { label: "Disconnected", color: "error" },
    idle: { label: "Idle", color: "default" },
    notConfigured: { label: "Not configured", color: "default" },
} as const;

/** Formats the request timezone and offset supplied by the API. */
export function formatHealthCheckTime(value: string): string
{
    const calendar = formatMasterCalendar(value.replace(/\.\d+(?=Z|[+-]\d{2}:\d{2}$)/u, ""), "DATETIME_TZ");
    const zone = value.endsWith("Z") || value.endsWith("+00:00") ? "UTC" : value.slice(-6);

    return `${calendar} ${zone}`;
}
