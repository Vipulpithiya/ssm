import type { ReactNode } from "react";

/** Current browser evidence from the existing transport owner. */
export type HealthCheckConnectionStatus = "connecting" | "connected" | "reconnecting" | "disconnected" | "idle" | "notConfigured";

/** Transport states observed by the application in the active browser tab. */
export interface HealthCheckConnectionStates
{
    readonly platform?: HealthCheckConnectionStatus;

    readonly chat?: HealthCheckConnectionStatus;

    readonly aiChat?: HealthCheckConnectionStatus;
}

/** Mounts the application's connection observer only while the dashboard is visible. */
export type HealthCheckConnectionsRenderer = (renderDashboard: (connections: HealthCheckConnectionStates) => ReactNode) => ReactNode;
