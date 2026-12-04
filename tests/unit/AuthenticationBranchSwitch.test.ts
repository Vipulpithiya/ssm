import { afterEach, describe, expect, it, vi } from "vitest";
import { deferredTokenApiClient } from "@/Infrastructure/Api/ApiClient";
import { authenticationService } from "@/Infrastructure/Authentication/AuthenticationService";
import { authenticationTokenStorage as storage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";

afterEach(() => { vi.restoreAllMocks(); storage.clear(); });

function pendingSwitch(returnedBranch = 5)
{
    storage.setToken("original-session");
    vi.spyOn(deferredTokenApiClient, "post").mockResolvedValue({ data: { success: true, token: "candidate-session",
        data: { tables: { Login_Branch_Switch: [ { ReturnVal: 1 } ] }, outputParameters: {} } }, headers: {} });
    let finish!: () => void;
    let ready!: () => void;
    const started = new Promise<void>(resolve => { ready = resolve; });
    vi.spyOn(deferredTokenApiClient, "get").mockImplementation(() => new Promise(resolve => {
        finish = () => resolve({ data: { tables: { Login_Session_Details: [ {
            Login_Branch_Code: returnedBranch, Login_Display_Name: "Tester", Login_Password_Changed_At: "2026-10-01",
        } ] } }, headers: {} });
        ready();
    }));
    return { started, finish: () => finish() };
}

describe("branch candidate verification", () =>
{
    it("commits only a verified candidate for the selected branch", async () =>
    {
        const pending = pendingSwitch();
        const request = authenticationService.switchBranchAsync(5);
        await pending.started;
        expect(storage.getToken()).toBe("original-session");
        pending.finish();
        expect((await request).branchCode).toBe(5);
        expect(storage.getToken()).toBe("candidate-session");
    });

    it("preserves a newer user's token when an older branch switch finishes", async () =>
    {
        const pending = pendingSwitch();
        const request = authenticationService.switchBranchAsync(5);
        await pending.started;
        storage.setToken("new-user-session");
        pending.finish();
        await expect(request).rejects.toThrow("session changed");
        expect(storage.getToken()).toBe("new-user-session");
    });

    it("preserves the original token if UTCLSDMAPI returns the wrong branch", async () =>
    {
        const pending = pendingSwitch(4);
        const request = authenticationService.switchBranchAsync(5);
        await pending.started;
        pending.finish();
        await expect(request).rejects.toThrow("returned branch 4");
        expect(storage.getToken()).toBe("original-session");
    });
});
