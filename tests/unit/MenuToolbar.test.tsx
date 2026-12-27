import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { buildMenuHierarchy } from "@/Infrastructure/Navigation/MenuService";
import type { MenuResponse } from "@/Infrastructure/Navigation/MenuWireContracts";
import { Toolbar } from "@/Presentation/ModelComponents/Toolbar/Toolbar";
import { MenuActionRouteHost } from "@/Presentation/Routes/MenuActionRouteHost";
import { MenuScreenHost } from "@/Presentation/Routes/MenuScreenHost";

const query = vi.hoisted(() => ({ data: [] as unknown[] }));
vi.mock("@/Application/Navigation/UseMenus", () => ({ useMenus: () => query }));
vi.mock("@/Presentation/Routes/ScreenRegistry", () => ({ renderRegisteredScreen: () => null }));
vi.mock("@/Presentation/Pages/Shared/DataGridActionPage", () => ({ DataGridActionPage: () => null }));
// Cash/Petty Cash action rows inspected in APISSM on 2026-10-29.
const cashResponse: MenuResponse = { outputParameters: {}, tables: {
    Login_Branch_Menus: [ { Menu_Code: "010907", Menu_Name: "Cash/Petty Cash", Menu_Is_Last_Level: true } ],
    Login_Branch_Menus_Actions: [
        { Menu_Code: "010907", Action_Code: "01", Action_Name: "New", Action_Icon: "e-icons e-plus", Menu_Action_Route: "Masters/Finance/BankCash?QString1=0&QString2=2001" },
        { Menu_Code: "010907", Action_Code: "02", Action_Name: "Edit", Action_Icon: "e-icons e-edit", Menu_Action_Route: "DataGrid?QString=010907-02" },
        { Menu_Code: "010907", Action_Code: "03", Action_Name: "Delete", Action_Icon: "e-icons e-trash", Menu_Action_Route: "DataGrid?QString=010907-03" },
        { Menu_Code: "010907", Action_Code: "04", Action_Name: "View", Action_Icon: "e-icons e-eye", Menu_Action_Route: "DataGrid?QString=010907-04" },
    ],
} };

describe("API-driven screen toolbar", () =>
{
    it.each([
        [ "20", "New", "Administration/Security/Roles?QString1=0" ],
        [ "04", "View", "DataGrid?QString=710301-04" ],
    ])("opens the first returned Roles action %s without reordering or requiring New", async (code, name, route) =>
    {
        query.data = buildMenuHierarchy(
            [ { Menu_Code: "710301", Menu_Name: "Roles", Menu_Is_Last_Level: true } ],
            [
                { Menu_Code: "710301", Action_Code: code, Action_Name: name, Menu_Action_Route: route },
                { Menu_Code: "710301", Action_Code: "01", Action_Name: "Edit", Menu_Action_Route: "DataGrid?QString=710301-02" },
            ],
        );
        function Destination(): React.JSX.Element
        {
            const location = useLocation();
            return <p>{location.pathname}{location.search}</p>;
        }
        render(<MemoryRouter initialEntries={[ "/menu/710301" ]}>
            <Routes>
                <Route path="/menu/:menuCode" element={<MenuScreenHost />} />
                <Route path="*" element={<Destination />} />
            </Routes>
        </MemoryRouter>);
        expect(await screen.findByText(`/${route}`)).toBeInTheDocument();
    });

    it.each([ "/Masters/Finance/BankCash?QString1=0&QString2=2001", "/menu/010907?__action404=01" ])
        ("keeps Cash/Petty Cash actions visible without a compiled form at %s", (path) =>
        {
            query.data = buildMenuHierarchy(cashResponse.tables.Login_Branch_Menus!, cashResponse.tables.Login_Branch_Menus_Actions!);
            render(<MemoryRouter initialEntries={[ path ]}>
                <Routes>
                    <Route path="/menu/:menuCode" element={<MenuScreenHost />} />
                    <Route path="*" element={<MenuActionRouteHost />} />
                </Routes>
            </MemoryRouter>);
            const toolbar = screen.getByRole("toolbar", { name: "Screen actions" });
            expect(within(toolbar).getAllByRole("button").map((button) => button.textContent)).toEqual([ "New", "Edit", "Delete", "View" ]);
            expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
        });

    it("binds API order and labels and adds an icon only to standard actions that have none", () =>
    {
        const actions = [
            { code: "20", name: "Approve / pay", route: "/approve", icon: "SaveIcon" },
            { code: "01", name: "Edit", route: "/edit", icon: null },
            { code: "05", name: "", route: "/unnamed", icon: null },
        ];
        const onAction = vi.fn();
        const { container } = render(<Toolbar actions={actions} onAction={onAction} />);
        const buttons = within(container).getAllByRole("button");
        expect(buttons.map((button) => button.textContent)).toEqual([ "Approve / pay", "Edit", "" ]);
        expect(buttons[0]).toHaveAttribute("aria-pressed", "true");
        expect(container.querySelectorAll("svg")).toHaveLength(2);
        expect(buttons[1]!.querySelector("svg")).not.toBeNull();
        expect(buttons[2]!.querySelector("svg")).toBeNull();
        fireEvent.click(buttons[0]!);
        expect(onAction).toHaveBeenCalledWith(actions[0]);
    });

    it("does not show another menu's toolbar for an unauthorized route", () =>
    {
        query.data = buildMenuHierarchy(cashResponse.tables.Login_Branch_Menus!, cashResponse.tables.Login_Branch_Menus_Actions!);
        render(<MemoryRouter initialEntries={[ "/ungranted/page" ]}><MenuActionRouteHost /></MemoryRouter>);
        expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
    });
});
