import { beforeEach, describe, expect, it, vi } from "vitest";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";

describe("authenticationTokenStorage", () =>
{
    const jwt = (login: number, branch: number, expires: number): string =>
        `test.${btoa(JSON.stringify({ Session_Login_ID: login, Session_Branch_Code: branch, Session_Tenant_Code: 1, exp: expires }))}.signature`;
    beforeEach(() =>
    {
        authenticationTokenStorage.clear();
        localStorage.clear();
    });

    it("normalizes Bearer tokens and only notifies when the value changes", () =>
    {
        const listener = vi.fn();
        const unsubscribe = authenticationTokenStorage.subscribe(listener);

        authenticationTokenStorage.setToken("Bearer abc123");
        authenticationTokenStorage.setToken("abc123");

        expect(authenticationTokenStorage.getToken()).toBe("abc123");
        expect(localStorage.getItem("utclsdm.authentication.token")).toBe("abc123");
        expect(listener).toHaveBeenCalledTimes(1);

        authenticationTokenStorage.clear();
        expect(authenticationTokenStorage.getToken()).toBeNull();
        expect(listener).toHaveBeenCalledTimes(2);
        unsubscribe();
    });

    it("changes session revision for a new user or branch, but not token renewal", () =>
    {
        authenticationTokenStorage.setToken(jwt(1, 1, 100));
        const initial = authenticationTokenStorage.getSessionRevision();
        authenticationTokenStorage.setToken(jwt(1, 1, 200));
        expect(authenticationTokenStorage.getSessionRevision()).toBe(initial);
        authenticationTokenStorage.setToken(jwt(1, 2, 200));
        expect(authenticationTokenStorage.getSessionRevision()).toBe(initial + 1);
        authenticationTokenStorage.setToken(jwt(2, 2, 200));
        expect(authenticationTokenStorage.getSessionRevision()).toBe(initial + 2);
    });

    it("notifies another tab's session replacement and clears its obsolete first-login gate", () =>
    {
        const original = jwt(1, 1, 100);
        const replacement = jwt(2, 2, 100);
        authenticationTokenStorage.setToken(original);
        authenticationTokenStorage.setFirstLoginRequired(true);
        const revision = authenticationTokenStorage.getSessionRevision();
        localStorage.setItem("utclsdm.authentication.token", replacement);
        window.dispatchEvent(new StorageEvent("storage", { key: "utclsdm.authentication.token", oldValue: original, newValue: replacement }));
        expect(authenticationTokenStorage.getSessionRevision()).toBe(revision + 1);
        expect(authenticationTokenStorage.getFirstLoginRequired()).toBe(false);
    });

    it("detects another tab clearing storage", () =>
    {
        authenticationTokenStorage.setToken(jwt(1, 1, 100));
        const listener = vi.fn();
        const unsubscribe = authenticationTokenStorage.subscribe(listener);
        localStorage.clear();
        window.dispatchEvent(new StorageEvent("storage", { key: null }));
        expect(listener).toHaveBeenCalledOnce();
        unsubscribe();
    });
});
