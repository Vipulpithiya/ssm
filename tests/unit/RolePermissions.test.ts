import { describe, expect, it } from "vitest";
import type { MenuNode } from "@/Domain/Navigation/Index";
import { catalogPermissionRows, onlyGrantedMenus, permissionKey, selectedPermissionRows, unrepresentedPermissions, updateSelection } from "@/Domain/Roles/RolePermissions";

const leaf: MenuNode = {
    code: "010101", name: "Product. / UOM", description: null, icon: "HomeIcon", parentCode: "01", sortOrder: "1",
    isLastLevel: true, children: [], actions: [
        { code: "A", name: "Approve.", route: "/approve", icon: "CheckIcon" },
        { code: "B", name: "Export / Email", route: "/export", icon: "ExportIcon" },
    ],
};
const other: MenuNode = { ...leaf, code: "020101", name: "Other", actions: [ { code: "01", name: "New", route: "/new", icon: null } ] };
const root: MenuNode = {
    code: "01", name: "Masters", description: null, icon: null, parentCode: null, sortOrder: "1",
    isLastLevel: false, actions: [], children: [ leaf, other ],
};

describe("read-only role permission display", () =>
{
    it("retains only assigned API actions and the parent hierarchy", () =>
    {
        const result = onlyGrantedMenus([ root ], [ { Role_Menu_Action_Menu_Code: "010101", Role_Menu_Action_Action_Code: "B" } ]);
        expect(result).toHaveLength(1);
        expect(result[0]?.name).toBe("Masters");
        expect(result[0]?.children).toHaveLength(1);
        expect(result[0]?.children[0]?.name).toBe("Product. / UOM");
        expect(result[0]?.children[0]?.actions).toEqual([ leaf.actions[1] ]);
    });

    it("shows no menu when the selected role has no assigned actions", () =>
    {
        expect(onlyGrantedMenus([ root ], [])).toEqual([]);
    });

    it("preserves unknown saved grants for display by exact DB code", () =>
    {
        const row = { Role_Menu_Action_Menu_Code: "unavailable", Role_Menu_Action_Action_Code: "88" };
        expect(unrepresentedPermissions([ root ], [ row ])).toEqual([ row ]);
        expect(unrepresentedPermissions([ root ], [ { Role_Menu_Action_Menu_Code: "010101", Role_Menu_Action_Action_Code: "A" } ])).toEqual([]);
    });

    it("encodes composite identifiers without delimiter collisions", () =>
    {
        expect(permissionKey("a|b", "c")).not.toBe(permissionKey("a", "b|c"));
    });

    it("includes both checked and unchecked database-defined actions in the editor", () =>
    {
        const rows = catalogPermissionRows([ root ]);
        expect(rows).toHaveLength(3);
        const assigned = new Set([ permissionKey("010101", "A") ]);
        const changed = updateSelection(assigned, [ permissionKey("010101", "B") ], true);
        const selected = selectedPermissionRows([ root ], changed);
        expect(selected).toEqual([
            { Role_Menu_Action_Menu_Code: "010101", Role_Menu_Action_Action_Code: "A" },
            { Role_Menu_Action_Menu_Code: "010101", Role_Menu_Action_Action_Code: "B" },
        ]);
        expect(updateSelection(changed, [ permissionKey("010101", "A") ], false).has(permissionKey("010101", "A"))).toBe(false);
    });
});
