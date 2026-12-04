import { AxiosError, AxiosHeaders, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { afterEach, describe, expect, it } from "vitest";
import { apiClient } from "@/Infrastructure/Api/ApiClient";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { authenticationService } from "@/Infrastructure/Authentication/AuthenticationService";

const originalAdapter = apiClient.defaults.adapter;
afterEach(() => { apiClient.defaults.adapter = originalAdapter; authenticationTokenStorage.clear(); });

function holdResponse()
{
    let finish!: (status: number, renewed?: string, data?: unknown) => void;
    let started!: () => void;
    const ready = new Promise<void>((resolve) => { started = resolve; });
    apiClient.defaults.adapter = (config: InternalAxiosRequestConfig) => new Promise((resolve, reject) =>
    {
        finish = (status, renewed, data = {}) =>
        {
            const response: AxiosResponse = { config, status, statusText: String(status), data,
                headers: new AxiosHeaders(renewed ? { "x-renewed-token": renewed } : {}) };
            if (status === 401) reject(new AxiosError("Unauthorized", "ERR_BAD_REQUEST", config, undefined, response));
            else resolve(response);
        };
        started();
    });
    return { ready, finish: (status: number, renewed?: string, data?: unknown) => finish(status, renewed, data) };
}

describe("request token ownership", () =>
{
    it("accepts renewal for the current session", async () =>
    {
        authenticationTokenStorage.setToken("current");
        const pending = holdResponse();
        const request = apiClient.get("/test");
        await pending.ready;
        pending.finish(200, "renewed-current");
        await request;
        expect(authenticationTokenStorage.getToken()).toBe("renewed-current");
    });

    it("ignores an older branch response after the session changed", async () =>
    {
        authenticationTokenStorage.setToken("branch-one");
        const pending = holdResponse();
        const request = apiClient.get("/test");
        await pending.ready;
        authenticationTokenStorage.setToken("branch-two");
        pending.finish(200, "renewed-branch-one");
        await request;
        expect(authenticationTokenStorage.getToken()).toBe("branch-two");
    });

    it("does not let Session/Initialize reapply a stale renewed token", async () =>
    {
        authenticationTokenStorage.setToken("old-user");
        const pending = holdResponse();
        const request = authenticationService.getSessionAsync();
        await pending.ready;
        authenticationTokenStorage.setToken("new-user");
        pending.finish(200, "renewed-old-user", { tables: {
            Login_Session_Details: [ { Login_Branch_Code: 1, Login_Display_Name: "Old user", Login_Password_Changed_At: "2026-10-01" } ],
            Login_Branch_List: [ { Branch_Code: 1, Branch_Name: "Branch one", Tenant_Code: 1, Tenant_Name: "Tenant" } ],
        } });
        await request;
        expect(authenticationTokenStorage.getToken()).toBe("new-user");
    });

    it.each([ true, false ])("clears a 401 only when it belongs to the current token: %s", async (current) =>
    {
        authenticationTokenStorage.setToken("old-user");
        const pending = holdResponse();
        const request = apiClient.get("/test").catch(() => undefined);
        await pending.ready;
        if (!current) authenticationTokenStorage.setToken("new-user");
        pending.finish(401);
        await request;
        expect(authenticationTokenStorage.getToken()).toBe(current ? null : "new-user");
    });
});
