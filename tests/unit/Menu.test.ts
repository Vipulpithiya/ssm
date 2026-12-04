import { describe, expect, it } from "vitest";
import { findMenuByCode, flattenMenus, getAncestorMenuCodes, getDefaultMenuAction, hasMenuAction, isAuthorizedMenuAction, type MenuNode } from "@/Domain/Navigation/Index";

const leaf: MenuNode = {
    actions: [ { code: "01", name: "View", route: "/view" } ],
    children: [],
    code: "010105",
    description: null,
    icon: null,
    isLastLevel: true,
    name: "UOM",
    parentCode: "0101",
    sortOrder: "1",
};

const menus: readonly MenuNode[] = [ {
    actions: [],
    children: [ {
        actions: [],
        children: [ leaf ],
        code: "0101",
        description: null,
        icon: null,
        isLastLevel: false,
        name: "Inventory",
        parentCode: "01",
        sortOrder: "1",
    } ],
    code: "01",
    description: null,
    icon: null,
    isLastLevel: false,
    name: "Masters",
    parentCode: null,
    sortOrder: "1",
} ];

describe("navigation helpers", () =>
{
    it("flattens hierarchy in server order", () =>
    {
        expect(flattenMenus(menus).map((menu) => menu.code)).toEqual([ "01", "0101", "010105" ]);
    });

    it("finds authorized menus and ancestors", () =>
    {
        expect(findMenuByCode(menus, "010105")?.name).toBe("UOM");
        expect(getAncestorMenuCodes(menus, "010105")).toEqual([ "01", "0101" ]);
        expect(findMenuByCode(menus, "missing")).toBeNull();
    });

    it("matches action grants by code or name", () =>
    {
        expect(hasMenuAction(leaf, "01")).toBe(true);
        expect(hasMenuAction(leaf, "view")).toBe(true);
        expect(hasMenuAction(leaf, "delete")).toBe(false);
    });

    it("requires the complete canonical action contract for dispatch", () =>
    {
        expect(isAuthorizedMenuAction(leaf, leaf.actions[0]!)).toBe(true);
        expect(isAuthorizedMenuAction(leaf, { code: "01", name: "View", route: "/different-route" })).toBe(false);
        expect(isAuthorizedMenuAction(leaf, { code: "99", name: "View", route: "/view" })).toBe(false);
    });

    it("selects the first action in API response order", () =>
    {
        const unordered = { ...leaf, actions: [
            { code: "10", name: "New", route: "/new" },
            { code: "02", name: "View", route: "/view" },
            { code: "01", name: "Edit", route: "/edit" },
        ] };

        expect(getDefaultMenuAction(unordered)?.name).toBe("New");
        expect(getDefaultMenuAction({ ...leaf, actions: [] })).toBeNull();
    });
});
