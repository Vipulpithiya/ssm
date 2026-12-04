const DefaultApiBaseUrl = "/UTCLSDMAPI";

function normalizeBaseUrl(value: string): string
{
    return value.trim().replace(/\/+$/u, "");
}

/** Provides the single browser API endpoint used by Infrastructure services. */
export const ApiConfiguration = {
    baseUrl: normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL || DefaultApiBaseUrl),
} as const;
