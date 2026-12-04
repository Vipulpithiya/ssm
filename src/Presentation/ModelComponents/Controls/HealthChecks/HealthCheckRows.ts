import type { HealthCheck } from "@citl/platform-core";
import type { HealthCheckConnectionStates } from "./HealthCheckConnectionStates.ts";
import type { HealthCheckRowStatus } from "./HealthCheckValues.ts";

/** Identifies the OpenAI chat endpoint in health-check display information. */
export const OpenAiChatCompletionsUrl = "https://api.openai.com/v1/chat/completions";

const SafeApplicationPaths = new Map([
    [ "api-liveness", "/api/health/live" ],
    [ "api-readiness", "/api/health/ready" ],
    [ "citl-tenant-postgresql", "/api/Administration/HealthChecks/Company" ],
]);

const BrowserHubs = [
    { key: "platform", name: "Platform SignalR", path: "/hubs/signalr" },
    { key: "chat", name: "Chat", path: "/hubs/chat" },
    { key: "aiChat", name: "AI Chat", path: "/hubs/aiChat" },
] as const;

/** Supplies safe display rows for the current dashboard scope. */
export interface HealthCheckRow
{
    readonly id: string;

    readonly group: string;

    readonly name: string;

    readonly status: HealthCheckRowStatus;

    readonly endpoint: string | null;

    readonly checkedAt: string | null;

    readonly durationMilliseconds: number | null;

    readonly detail: string | null;
}

function mapCheck(check: HealthCheck, origin: string, scope: "application" | "company"): HealthCheckRow
{
    const path = SafeApplicationPaths.get(check.key);
    const endpoint = check.key === "citl-openai" ? OpenAiChatCompletionsUrl : path === undefined || origin.length === 0 ? null : origin + path;

    return {
        ...check,
        id: `${scope}:${check.key}`,
        group: scope === "company" ? "Active company" : check.group,
        endpoint,
    };
}

/** Uses the platform's public origin and known paths for browser-safe links. */
export function createHealthCheckRows(application: readonly HealthCheck[], company: readonly HealthCheck[], connections: HealthCheckConnectionStates, origin: string): readonly HealthCheckRow[]
{
    return [
        ...application.map((check) => mapCheck(check, origin, "application")),
        ...company.map((check) => mapCheck(check, origin, "company")),
        ...BrowserHubs.map(({ key, name, path }): HealthCheckRow =>
        {
            const status = connections[key] ?? "notConfigured";

            return {
                id: `hub:${key}`,
                group: "Browser connections",
                name,
                status,
                endpoint: status === "notConfigured" || origin.length === 0 ? null : origin + path,
                checkedAt: null,
                durationMilliseconds: null,
                detail: null,
            };
        }),
    ];
}
