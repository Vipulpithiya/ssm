import { describe, expect, it } from "vitest";
import {
    findMenuActionRouteMatch,
    getMenuActionNavigationTarget,
    newRecordNavigationTarget,
    resolveMenuActionRoute,
} from "@/Application/Navigation/Index";
import type { MenuNode } from "@/Domain/Navigation/Index";

it("uses the granted New route and preserves its configured parameters", () => {
    expect(newRecordNavigationTarget([ { code: "01", name: "Create", route: "Masters/Finance/BankCash?QString1=0&QString2=2001" } ]))
        .toBe("/Masters/Finance/BankCash?QString1=0&QString2=2001");
    expect(newRecordNavigationTarget([ { code: "02", name: "Edit", route: "DataGrid?QString=010101-02" } ])).toBeNull();
    expect(newRecordNavigationTarget([ { code: "01", name: "New", route: "DataGrid?QString=710301-01" } ])).toBeNull();
});

const uomMenu: MenuNode = {
    actions: [
        { code: "01", name: "New", route: "Master/Inventory/UOM?QString1=0" },
        { code: "02", name: "Edit", route: "DataGrid?QString=010101-02" },
        { code: "03", name: "Delete", route: "DataGrid?QString=010101-03" },
        { code: "04", name: "View", route: "DataGrid?QString=010101-04" },
    ],
    children: [],
    code: "010101",
    description: null,
    icon: null,
    isLastLevel: true,
    name: "UOM",
    parentCode: null,
    sortOrder: "1",
};

describe("Menu_Action_Route resolver", () =>
{
    it("keeps a direct master page route instead of rewriting it to /menu", () =>
    {
        const result = resolveMenuActionRoute("Master/Inventory/UOM?QString1=0");

        expect(result).toMatchObject({
            kind: "page",
            legacyPath: "Master/Inventory/UOM",
            mode: "new",
            recordKey: "0",
            search: "?QString1=0",
        });
        expect(getMenuActionNavigationTarget(result)).toBe("/Master/Inventory/UOM?QString1=0");
    });

    it("keeps the DataGrid QString action route exactly", () =>
    {
        const result = resolveMenuActionRoute("DataGrid?QString=010101-04");
        expect(result).toMatchObject({
            configCode: "010101-04",
            kind: "data-grid",
            search: "?QString=010101-04",
        });
        expect(getMenuActionNavigationTarget(result)).toBe("/DataGrid?QString=010101-04");
    });

    it("maps the current action URL back to the owning menu and exact action", () =>
    {
        expect(findMenuActionRouteMatch([ uomMenu ], "/DataGrid", "?QString=010101-04")).toMatchObject({
            action: { code: "04", name: "View" },
            menu: { code: "010101" },
        });
        expect(findMenuActionRouteMatch([ uomMenu ], "/Master/Inventory/UOM", "?QString1=0")).toMatchObject({
            action: { code: "01", name: "New" },
            menu: { code: "010101" },
        });
    });

    it("keeps the owning menu selected when a form later uses a record QString1", () =>
    {
        expect(findMenuActionRouteMatch([ uomMenu ], "/Master/Inventory/UOM", "?QString1=42")).toMatchObject({
            action: null,
            menu: { code: "010101" },
        });
    });

    it("rejects incomplete DataGrid and unsafe routes", () =>
    {
        expect(resolveMenuActionRoute("DataGrid").kind).toBe("unsupported");
        expect(resolveMenuActionRoute("https://example.com/Branch").kind).toBe("unsupported");
        expect(resolveMenuActionRoute("javascript:alert(1)").kind).toBe("unsupported");
        expect(resolveMenuActionRoute("//example.com/Branch").kind).toBe("unsupported");
        expect(resolveMenuActionRoute("Administration\\Organization\\Branch?QString1=0").kind).toBe("unsupported");
        expect(resolveMenuActionRoute("Administration/Organization/Branch?QString1=0#x").kind).toBe("unsupported");
    });
});
