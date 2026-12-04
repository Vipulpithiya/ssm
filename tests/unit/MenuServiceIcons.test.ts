import { describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock("@/Infrastructure/Api/Index", () => ({ apiClient: api }));

import { menuService } from "@/Infrastructure/Navigation/MenuService";

describe("menu and action icon fields from UTCLSDMAPI", () =>
{
    it("preserves the API icon names and keeps absent/blank values null", async () =>
    {
        api.get.mockResolvedValueOnce({ data: { outputParameters: {}, tables: {
            Login_Branch_Menus: [
                { Menu_Code: "01", Menu_Name: "Inventory.", Menu_Description: "Inventory / with punctuation.", Menu_Icon: " HomeIcon " },
                { Menu_Code: "0101", Menu_Name: "UOM", Menu_Parent_Code: "01", Menu_Icon: null, Menu_Is_Last_Level: true },
            ],
            Login_Branch_Menus_Actions: [
                { Menu_Code: "0101", Action_Code: "01", Action_Name: "New.", Menu_Action_Route: "/new", Action_Icon: "SaveIcon" },
                { Menu_Code: "0101", Action_Code: "02", Action_Name: "Edit", Menu_Action_Route: "/edit", Action_Icon: null },
                { Menu_Code: "0101", Action_Code: "03", Action_Name: "Delete", Menu_Action_Route: "/delete", Action_Icon: " TrashIcon " },
                { Menu_Code: "0101", Action_Code: "04", Action_Name: "View", Menu_Action_Route: "/view", Action_Icon: "   " },
            ],
        } } });
        const menus = await menuService.getMenusAsync();
        expect(menus[0]?.icon).toBe("HomeIcon");
        expect(menus[0]?.name).toBe("Inventory.");
        expect(menus[0]?.description).toBe("Inventory / with punctuation.");
        expect(menus[0]?.children[0]?.icon).toBeNull();
        expect(menus[0]?.children[0]?.actions).toEqual([
            { code: "01", name: "New.", route: "/new", icon: "SaveIcon" },
            { code: "02", name: "Edit", route: "/edit", icon: null },
            { code: "03", name: "Delete", route: "/delete", icon: "TrashIcon" },
            { code: "04", name: "View", route: "/view", icon: null },
        ]);
        expect(api.get).toHaveBeenLastCalledWith("/api/Login/Branch/Menu", { signal: undefined });
    });

    it("keeps response order and empty labels without substituting legacy icon fields", async () =>
    {
        api.get.mockResolvedValueOnce({ data: { tables: {
            Login_Branch_Menus: [ { Menu_Code: "010907", Menu_Name: "Cash/Petty Cash", Menu_Is_Last_Level: true } ],
            Login_Branch_Menus_Actions: [
                { Menu_Code: "010907", Action_Code: "20", Action_Name: "Pay / approve", Menu_Action_Route: "/pay", Action_Icon: null, Menu_Action_Icon: "SaveIcon" },
                { Menu_Code: "010907", Action_Code: "01", Action_Name: "", Menu_Action_Route: "/empty", Action_Button_Icon: "EditIcon" },
            ],
        } } });
        const menus = await menuService.getMenusAsync();
        expect(menus[0]?.actions).toEqual([
            { code: "20", name: "Pay / approve", route: "/pay", icon: null },
            { code: "01", name: "", route: "/empty", icon: null },
        ]);
    });
});
