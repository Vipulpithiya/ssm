import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from "axios";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { loadingActivity } from "@/Shared/LoadingActivity";
import { ApiConfiguration } from "./ApiConfiguration";

export type ApiLoadingMode = "background" | "local";

declare module "axios"
{
    interface AxiosRequestConfig
    {
        loadingMode?: ApiLoadingMode;
    }
}

interface ApiClientOptions
{
    readonly clearStoredTokenOnUnauthorized: boolean;
    readonly persistRenewedToken: boolean;
}

function usesCurrentToken(config?: InternalAxiosRequestConfig): boolean
{
    const token = authenticationTokenStorage.getToken();
    return token !== null && config?.headers.get("Authorization") === `Bearer ${token}`;
}

function createApiClient(options: ApiClientOptions): AxiosInstance
{
    const client = axios.create({
        baseURL: ApiConfiguration.baseUrl,
        headers: {
            Accept: "application/json",
            "Cache-Control": "no-cache, no-store, must-revalidate",
            Pragma: "no-cache",
        },
        timeout: 30_000,
    });

    client.interceptors.request.use((config) =>
    {
        const token = authenticationTokenStorage.getToken();
        if (token !== null && !config.headers.Authorization)
        {
            config.headers.Authorization = `Bearer ${token}`;
        }

        if (!config.headers["Cache-Control"])
        {
            config.headers["Cache-Control"] = "no-cache, no-store, must-revalidate";
        }
        if (!config.headers["Pragma"])
        {
            config.headers["Pragma"] = "no-cache";
        }

        if (config.loadingMode !== "local")
        {
            const transport = config.adapter ?? client.defaults.adapter;
            config.adapter = async (request) =>
            {
                const finish = loadingActivity.begin({ blocking: request.loadingMode !== "background" });
                try { return await axios.getAdapter(transport, request)(request); }
                finally { finish(); }
            };
        }

        return config;
    });

    client.interceptors.response.use((response) =>
    {
        if (options.persistRenewedToken && usesCurrentToken(response.config))
        {
            const renewedToken = response.headers["x-renewed-token"];
            if (typeof renewedToken === "string" && renewedToken.trim().length > 0)
            {
                authenticationTokenStorage.renewToken(renewedToken);
            }
        }

        return response;
    }, (error: unknown) =>
    {
        if (options.clearStoredTokenOnUnauthorized && axios.isAxiosError(error) && error.response?.status === 401 && usesCurrentToken(error.config))
        {
            authenticationTokenStorage.clear();
        }

        return Promise.reject(error);
    });

    return client;
}

/** Shared UTCLSDMAPI HTTP client with Bearer-token attachment and renewal support. */
export const apiClient = createApiClient({
    clearStoredTokenOnUnauthorized: true,
    persistRenewedToken: true,
});

/** Authenticated client for validating replacement tokens before changing stored session state. */
export const deferredTokenApiClient = createApiClient({
    clearStoredTokenOnUnauthorized: false,
    persistRenewedToken: false,
});
