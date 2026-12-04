import { fireEvent, render, screen } from "@testing-library/react";
import { Suspense, type PropsWithChildren } from "react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import type { MenuNode } from "@/Domain/Navigation/Menu";
import { renderRegisteredScreen } from "@/Presentation/Routes/ScreenRegistry";

const warehouseDetails = vi.hoisted(() => ({ details: { WH_Code: 7, WH_Name: "Loaded warehouse", WH_Is_Active: true } }));

vi.mock("@/Application/Inventory/UseWarehouse", () => ({
    useWarehouseDetails: (code: number) => ({ data: code === 7 ? warehouseDetails : undefined }),
    useWarehouseSave: () => ({ isPending: false }),
}));
vi.mock("@/Application/Inventory/UseBin", () => ({ useBinDetails: () => ({}), useBinSave: () => ({ isPending: false }), useActiveWarehouses: () => ({ data: [] }) }));
vi.mock("@/Presentation/Pages/Shared/ScreenPage", () => ({ ScreenPage: ({ children }: PropsWithChildren) => <main>{children}</main> }));
vi.mock("@/Presentation/ModelComponents/DatabaseIcon/DatabaseIcon", () => ({ renderDatabaseIcon: () => null }));
vi.mock("@/Presentation/ModelComponents/FormFooter/FormFooter", () => ({
    FormFooter: ({ saveLabel, saveDisabled, resetDisabled, onReset }: { saveLabel: string; saveDisabled: boolean; resetDisabled: boolean; onReset: () => void }) =>
        <footer><button type="submit" disabled={saveDisabled}>{saveLabel}</button><button type="button" disabled={resetDisabled} onClick={onReset}>Reset</button></footer>,
}));
vi.mock("@/Presentation/ModelComponents/AppControls", () => ({
    TextBox: ({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) =>
        <label>{label}<input value={value} onChange={(event) => onChange(event.currentTarget.value)} /></label>,
    DropDown: () => null, CheckBox: () => null, Message: () => null, PageLoader: () => null, showOperationResult: vi.fn(),
}));

// Menu and grid metadata checked read-only in APISSM on 2026-11-04.
it.each([ [ "010101", "Warehouse Name" ], [ "010103", "BIN Name" ] ])("opens menu %s in its database-matched screen", { timeout: 15_000 }, async (code, label) =>
{
    const menu: MenuNode = { code, name: label, description: null, parentCode: null, icon: null, sortOrder: null, isLastLevel: true, actions: [], children: [] };
    render(<MemoryRouter><Suspense fallback={<p>Loading</p>}>{renderRegisteredScreen({ menu })}</Suspense></MemoryRouter>);
    expect(await screen.findByRole("textbox", { name: label, exact: true }, { timeout: 10_000 })).toHaveValue("");
    expect(screen.getByRole("button", { name: "Save", exact: true })).toBeDisabled();
});

it("restores loaded master data through the shared Reset action", async () =>
{
    const menu: MenuNode = { code: "010101", name: "Warehouse", description: null, parentCode: null, icon: null, sortOrder: null, isLastLevel: true, actions: [], children: [] };
    render(<MemoryRouter><Suspense fallback={<p>Loading</p>}>{renderRegisteredScreen({ menu, record: { key: "7", actionCode: "02" } })}</Suspense></MemoryRouter>);
    const name = await screen.findByRole("textbox", { name: "Warehouse Name", exact: true });
    expect(name).toHaveValue("Loaded warehouse");
    fireEvent.change(name, { target: { value: "Draft change" } });
    expect(screen.getByRole("button", { name: "Update" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(name).toHaveValue("Loaded warehouse");
    expect(screen.getByRole("button", { name: "Update" })).toBeDisabled();
});
