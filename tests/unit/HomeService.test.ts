import { describe, expect, it, vi } from "vitest";

const requests = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/Infrastructure/Api/Index", () => ({ apiClient: requests }));

import { getHomeActivityAsync, getHomeSummaryAsync } from "@/Infrastructure/Home/HomeService";

describe("Home API-owned display values", () =>
{
    it.each([
        { tenant: [{ Tenant_Name: "Tenant", Tenant_Logo: "logo", Tenant_Description: "Description" }] },
        { tenant: { Tenant_Name: "Tenant", Tenant_Logo: "logo", Tenant_Description: "Description" } },
    ])("reads tenant branding from the API table", async ({ tenant }) =>
    {
        requests.get.mockResolvedValueOnce({ data: { tables: { Tenant_Master_Image: tenant } } });
        expect((await getHomeSummaryAsync()).tenant).toEqual({ name: "Tenant", logo: "logo", description: "Description" });
    });

    it("keeps exact menu names, punctuation, separators, and API icon identifiers", async () =>
    {
        requests.get.mockResolvedValueOnce({ data: { tables: {
            Home_Page_User: [ {
                Login_Greeting: "Welcome.", Login_Display_Name: "Someone.", Login_Email: "a@b.example",
            } ],
            Home_Page_Favorite_Menus: [
                { Login_Favorite_Menu_Code: "01", Login_Favorite_Sort_Order: 1, Menu_Name: "Product.", Menu_Parent_Path: "Masters / Inventory.", Menu_Icon: "FileDocumentIcon" },
                { Login_Favorite_Menu_Code: "02", Login_Favorite_Sort_Order: 2, Menu_Name: ".", Menu_Parent_Path: ".", Menu_Icon: null },
            ],
        } } });
        const summary = await getHomeSummaryAsync();
        expect(summary.greeting).toBe("Welcome.");
        expect(summary.name).toBe("Someone.");
        expect(summary.favorites).toEqual([
            { code: "01", name: "Product.", path: "Masters / Inventory.", icon: "FileDocumentIcon", lastOpened: null },
            { code: "02", name: ".", path: ".", icon: null, lastOpened: null },
        ]);
        expect(requests.get).toHaveBeenLastCalledWith("/api/Home/Initialize", { signal: undefined });
    });

    it("does not invent a name or transform the recent menu's parent path", async () =>
    {
        requests.get.mockResolvedValueOnce({ data: { tables: {
            Home_Previous_Login: [],
            Home_Recent_Menus: [ { Login_Recent_Menu_Code: "03", Menu_Name: "Recent / Name", Menu_Parent_Path: "One > Two / Three", Menu_Icon: "HomeIcon", Login_Recent_Last_Opened_At: "2026-10-11T00:00:00Z" } ],
        } } });
        const activity = await getHomeActivityAsync();
        expect(activity.recents).toEqual([ {
            code: "03", name: "Recent / Name", path: "One > Two / Three", icon: "HomeIcon", lastOpened: "2026-10-11T00:00:00Z",
        } ]);
    });
});
