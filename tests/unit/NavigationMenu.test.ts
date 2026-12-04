import { describe, expect, it } from "vitest";
import type { MenuNode } from "@/Domain/Navigation/Index";
import { getAccordionExpandedIds } from "@/Presentation/ModelComponents/NavigationMenu/NavigationMenuAccordion";

function menu(code: string, parentCode: string | null, children: readonly MenuNode[] = []): MenuNode
{
    return {
        actions: [],
        children,
        code,
        description: null,
        icon: null,
        isLastLevel: children.length === 0,
        name: code,
        parentCode,
        sortOrder: null,
    };
}

const menus: readonly MenuNode[] = [
    menu("01", null, [
        menu("0101", "01", [ menu("010101", "0101") ]),
        menu("0102", "01", [ menu("010201", "0102") ]),
    ]),
    menu("71", null, [
        menu("7101", "71", [ menu("710101", "7101") ]),
    ]),
];

describe("NavigationMenu accordion expansion", () =>
{
    it("collapses another root branch and its descendants", () =>
    {
        expect(getAccordionExpandedIds(menus, [ "01", "0101", "71" ], "71")).toEqual([ "71" ]);
    });

    it("collapses sibling branches at the same nested level but keeps the parent", () =>
    {
        expect(getAccordionExpandedIds(menus, [ "01", "0101", "0102" ], "0102")).toEqual([ "01", "0102" ]);
    });

    it("keeps the remaining list when a node is being collapsed", () =>
    {
        expect(getAccordionExpandedIds(menus, [ "01" ], "0101")).toEqual([ "01" ]);
    });
});
