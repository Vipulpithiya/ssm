import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ButtonHTMLAttributes, PropsWithChildren } from "react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
import type { MenuNode } from "@/Domain/Navigation/Menu";
import { BrandPage } from "@/Presentation/Pages/Masters/Inventory/BrandPage";
import { ManufacturerPage } from "@/Presentation/Pages/Masters/Inventory/ManufacturerPage";
import { UomPage } from "@/Presentation/Pages/Masters/Inventory/UomPage";
import { GroupPage } from "@/Presentation/Pages/Masters/Inventory/GroupPage";
import { SubGroupPage } from "@/Presentation/Pages/Masters/Inventory/SubGroupPage";
import { authenticationTokenStorage as storage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";

const mocks = vi.hoisted(() => ({
    save: vi.fn(), refetch: vi.fn(), show: vi.fn(),
    brand: { Brand_Code: 7, Brand_Name: "Existing", Brand_Is_Active: true },
    manufacturer: { Manufacturer_Code: 7, Manufacturer_Name: "Existing", Manufacturer_Is_Active: true },
    uom: { UOM_Code: 7, UOM_Name: "Existing", UOM_Is_Active: true },
    group: { Group_Code: 7, Group_Name: "Existing", Group_Category_Code: 2, Group_Is_Active: true },
    subGroup: { SubGroup_Code: 7, SubGroup_Name: "Existing", SubGroup_Group_Code: 2, SubGroup_Is_Active: true },
}));
vi.mock("@/Application/Inventory/UseBrand", () => ({ useBrandDetails: () => ({ data: { details: mocks.brand }, refetch: mocks.refetch }), useBrandSave: () => ({ mutateAsync: mocks.save, isPending: false }) }));
vi.mock("@/Application/Inventory/UseManufacturer", () => ({ useManufacturerDetails: () => ({ data: { details: mocks.manufacturer }, refetch: mocks.refetch }), useManufacturerSave: () => ({ mutateAsync: mocks.save, isPending: false }) }));
vi.mock("@/Application/Inventory/UseUom", () => ({ useUomDetails: () => ({ data: { details: mocks.uom }, refetch: mocks.refetch }), useUomSave: () => ({ mutateAsync: mocks.save, isPending: false }) }));
vi.mock("@/Application/Inventory/UseGroup", () => ({ useGroupDetails: () => ({ data: { details: mocks.group, inactiveCategories: [] }, refetch: mocks.refetch }), useActiveCategories: () => ({ data: [] }), useGroupSave: () => ({ mutateAsync: mocks.save, isPending: false }) }));
vi.mock("@/Application/Inventory/UseSubGroup", () => ({ useSubGroupDetails: () => ({ data: { details: mocks.subGroup, inactiveGroups: [] }, refetch: mocks.refetch }), useActiveGroups: () => ({ data: [] }), useSubGroupSave: () => ({ mutateAsync: mocks.save, isPending: false }) }));
vi.mock("@/Presentation/Pages/Shared/ScreenPage", () => ({ ScreenPage: ({ children }: PropsWithChildren) => <main>{children}</main> }));
vi.mock("@/Presentation/ModelComponents/AppControls", () => ({
    Button: ({ children, type, disabled, onClick }: ButtonHTMLAttributes<HTMLButtonElement>) => <button type={type} disabled={disabled} onClick={onClick}>{children}</button>,
    TextBox: ({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) => <label>{label}<input value={value} onChange={event => onChange(event.target.value)} /></label>,
    DropDown: () => null, CheckBox: () => null, Message: () => null, PageLoader: () => null,
    showOperationResult: mocks.show,
}));
const token = (user: number, branch: number, expires = 100) => `test.${btoa(JSON.stringify({ Session_Login_ID: user, Session_Branch_Code: branch, Session_Tenant_Code: 1, exp: expires }))}.signature`;
const menu: MenuNode = { code: "test", name: "Inventory", description: null, parentCode: null, icon: null, sortOrder: null, isLastLevel: true, actions: [], children: [] };
beforeEach(() => { mocks.save.mockReset(); mocks.refetch.mockReset(); mocks.show.mockReset(); storage.setToken(token(1, 4)); });

it.each([
    { label: "Brand Name", Page: BrandPage }, { label: "Manufacturer Name", Page: ManufacturerPage },
    { label: "UOM Name", Page: UomPage }, { label: "Group Name", Page: GroupPage }, { label: "SubGroup Name", Page: SubGroupPage },
])("ignores a late $label Save after switching branch", async ({ label, Page }) =>
{
    let finish!: (value: unknown) => void;
    mocks.save.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    render(<MemoryRouter initialEntries={[ "/record?QString1=7" ]}><Page menu={menu} /></MemoryRouter>);
    fireEvent.change(screen.getByRole("textbox", { name: label, exact: true }), { target: { value: "Changed" } });
    fireEvent.click(screen.getByRole("button", { name: "Update", exact: true }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledOnce());
    act(() => storage.setToken(token(1, 5)));
    await act(async () => { finish({ message: "Old branch saved", severity: "success" }); });
    expect(mocks.show).not.toHaveBeenCalled();
    expect(mocks.refetch).not.toHaveBeenCalled();
});

it("ignores an old user's Save failure", async () =>
{
    let fail!: (reason: Error) => void;
    mocks.save.mockImplementation(() => new Promise((_resolve, reject) => { fail = reject; }));
    render(<MemoryRouter initialEntries={[ "/record?QString1=7" ]}><UomPage menu={menu} /></MemoryRouter>);
    fireEvent.change(screen.getByRole("textbox", { name: "UOM Name" }), { target: { value: "Changed" } });
    fireEvent.click(screen.getByRole("button", { name: "Update", exact: true }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledOnce());
    act(() => storage.setToken(token(2, 4)));
    await act(async () => { fail(new Error("Old user's private failure")); });
    expect(mocks.show).not.toHaveBeenCalled();
});

it("keeps a same-session Save result through token renewal", async () =>
{
    let finish!: (value: unknown) => void;
    mocks.save.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    render(<MemoryRouter initialEntries={[ "/record?QString1=7" ]}><UomPage menu={menu} /></MemoryRouter>);
    fireEvent.change(screen.getByRole("textbox", { name: "UOM Name" }), { target: { value: "Changed" } });
    fireEvent.click(screen.getByRole("button", { name: "Update", exact: true }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledOnce());
    act(() => storage.renewToken(token(1, 4, 200)));
    await act(async () => { finish({ message: "Saved", severity: "success" }); });
    expect(mocks.show).toHaveBeenCalledOnce();
    expect(mocks.refetch).toHaveBeenCalledOnce();
});
