import { beforeEach, describe, expect, it, vi } from "vitest";

const requests = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock("@/Infrastructure/Api/Index", () => ({ apiClient: requests }));

import { roleService } from "@/Infrastructure/Roles/RoleService";

describe("read-only role permissions UTCLSDMAPI contracts", () =>
{
    beforeEach(() => { requests.get.mockReset(); requests.post.mockReset(); });

    it("reads branch-scoped role details and exact saved permission pairs", async () =>
    {
        const role = { Role_Code: 27, Role_Branch_Code: 4, Role_Name: "Admin.", Role_Description: "Scope / 1", Role_Is_Active: true };
        const permissions = [ { Role_Menu_Action_Menu_Code: "010101", Role_Menu_Action_Action_Code: "09" } ];
        requests.get.mockResolvedValueOnce({ data: { tables: { Role_Details: [ role ], Role_Menu_Action_Mapping: permissions } } });
        await expect(roleService.details(27, 4)).resolves.toEqual({ role, permissions });
        expect(requests.get).toHaveBeenCalledWith("/api/Administration/Security/Role/Details", { params: { QString1: 27 }, signal: undefined });
        expect(requests.post).not.toHaveBeenCalled();
    });

    it("refuses a role returned from another branch", async () =>
    {
        requests.get.mockResolvedValueOnce({ data: { tables: { Role_Details: [ { Role_Code: 27, Role_Branch_Code: 5 } ], Role_Menu_Action_Mapping: [] } } });
        await expect(roleService.details(27, 4)).rejects.toThrow("selected branch");
    });

    it("does not silently report zero permissions if the mapping result is missing", async () =>
    {
        requests.get.mockResolvedValueOnce({ data: { tables: { Role_Details: [ { Role_Code: 27, Role_Branch_Code: 4 } ] } } });
        await expect(roleService.details(27, 4)).rejects.toThrow("not returned by UTCLSDMAPI");
    });

    it("loads role choices from the current branch's Users/Details", async () =>
    {
        requests.get.mockResolvedValueOnce({ data: { tables: { Role_Master: [ { Role_Code: 27, Role_Name: "Admin (HO)", Role_Description: null } ] } } });
        await expect(roleService.activeRoles()).resolves.toHaveLength(1);
        expect(requests.get).toHaveBeenCalledWith("/api/Administration/Security/Users/Details", { params: { QString1: 0 }, signal: undefined });
        expect(requests.post).not.toHaveBeenCalled();
    });

    it("posts selected mappings with unchanged role details and displays exact DB feedback", async () =>
    {
        const payload = { Role_Code: 27, Role_Name: "Admin (HO)", Role_Description: "Scope / Branch", Role_Is_Active: true,
            Role_Menu_Action_Mapping: [ { Role_Menu_Action_Menu_Code: "0101", Role_Menu_Action_Action_Code: "07" } ] };
        requests.post.mockResolvedValueOnce({ data: { tables: { sp_Role_Master: [ { ReturnVal: 1, ReturnType: "success", ReturnMessage: "Updated.|Admin (HO)" } ] } } });
        await expect(roleService.savePermissions(payload)).resolves.toEqual({ severity: "success", message: "Updated.|Admin (HO)" });
        expect(requests.post).toHaveBeenCalledWith("/api/Administration/Security/Role/Save", {
            Role_Code: 27, Role_Name: "Admin (HO)", Role_Description: "Scope / Branch", Role_Is_Active: true,
            Role_Menu_Action_Mapping: [ { Menu_Code: "0101", Action_Code: "07" } ],
        });
    });

    it("rejects SQL business failures even when HTTP returns 200", async () =>
    {
        requests.post.mockResolvedValueOnce({ data: { outputParameters: { ResultVal: -1, ResultType: "error", ResultMessage: "Role update rejected." } } });
        await expect(roleService.savePermissions({ Role_Code: 27, Role_Name: "Admin", Role_Description: "", Role_Is_Active: true, Role_Menu_Action_Mapping: [] }))
            .rejects.toThrow("Role update rejected.");
    });
});
