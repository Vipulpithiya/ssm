import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ButtonHTMLAttributes, PropsWithChildren } from "react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MenuNode } from "@/Domain/Navigation/Menu";
import { CustomerPage } from "@/Presentation/Pages/Masters/Sales/CustomerPage";
import { SupplierPage } from "@/Presentation/Pages/Masters/Purchase/SupplierPage";

const fixture = vi.hoisted(() => ({
    saveCustomer: vi.fn(), saveSupplier: vi.fn(),
    details: {
        SL_ID: 7, SL_Name: "Existing account", SL_City: "Hyderabad", SL_State_Code: 36,
        SL_Is_Active: true, SL_Contact_Person: "Contact", SL_Email: "test@example.com", SL_Mobile_No1: "9876543210",
        SL_Address1: "Address one", SL_Address2: "Address two", SL_Address3: "Address three", SL_PIN: "500001",
        SL_WebSite: "https://example.com", SL_GSTIN: "36ABCDE1234F1Z5", SL_PAN_No: "ABCDE1234F",
        SL_IFSC_Code: "SBIN0001234", SL_Account_No: "1234567890", SL_Is_SMS_Enabled: false,
        SL_Is_Customer: false, SL_Is_Supplier: false, SL_Customer_Type_Code: 7, SL_Supplier_Type_Code: 7,
        SL_Customer_Credit_Limit: 100, SL_Customer_Credit_Days: 1, SL_Supplier_Credit_Limit: 100, SL_Supplier_Credit_Days: 1,
    },
}));
vi.mock("@/Application/Sales/UseCustomer", () => ({
    useCustomerDetails: () => ({ data: { details: fixture.details }, refetch: vi.fn() }),
    useCustomerSave: () => ({ mutateAsync: fixture.saveCustomer, isPending: false }),
    useActiveCustomerTypes: () => ({ data: [ { Col1: 7, Col2: "Retail" } ] }),
    useSystemStates: () => ({ data: [ { Col1: 36, Col2: "Telangana" } ] }),
}));
vi.mock("@/Application/Purchase/UseSupplier", () => ({
    useSupplierDetails: () => ({ data: { details: fixture.details }, refetch: vi.fn() }),
    useSupplierSave: () => ({ mutateAsync: fixture.saveSupplier, isPending: false }),
    useActiveSupplierTypes: () => ({ data: [ { Col1: 7, Col2: "Retail" } ] }),
    useSystemStates: () => ({ data: [ { Col1: 36, Col2: "Telangana" } ] }),
}));
vi.mock("@/Presentation/Pages/Shared/ScreenPage", () => ({ ScreenPage: ({ children }: PropsWithChildren) => <main>{children}</main> }));
vi.mock("@/Presentation/ModelComponents/AppControls", () => ({
    Button: ({ children, type, disabled, onClick }: ButtonHTMLAttributes<HTMLButtonElement>) => <button type={type} disabled={disabled} onClick={onClick}>{children}</button>,
    TextBox: ({ label, value, error, onChange }: { label: string; value: string; error?: string; onChange: (value: string) => void }) => <label>{label}<input value={value} onChange={event => onChange(event.target.value)} />{error && <span role="alert">{error}</span>}</label>,
    DropDown: () => null, CheckBox: () => null, Message: () => null, PageLoader: () => null, showOperationResult: vi.fn(),
}));
const menu: MenuNode = { code: "test", name: "Account", description: null, parentCode: null, icon: null, sortOrder: null, isLastLevel: true, actions: [], children: [] };
beforeEach(() => {
    fixture.saveCustomer.mockReset().mockResolvedValue({ message: "Saved", severity: "success" });
    fixture.saveSupplier.mockReset().mockResolvedValue({ message: "Saved", severity: "success" });
});

describe("validated credit values reach Save unchanged", () =>
{
    it.each([ [ "1e2", 100 ], [ "0x10", 16 ] ] as const)("saves Customer Credit Days %s as %s", async (input, expected) =>
    {
        render(<MemoryRouter initialEntries={[ "/record?QString1=7" ]}><CustomerPage menu={menu} /></MemoryRouter>);
        fireEvent.change(screen.getByRole("textbox", { name: "Credit Days", exact: true }), { target: { value: input } });
        fireEvent.click(screen.getByRole("button", { name: "Update", exact: true }));
        await waitFor(() => expect(fixture.saveCustomer).toHaveBeenCalledOnce());
        expect(fixture.saveCustomer.mock.calls[0]?.[0]).toMatchObject({ SL_ID: 7, SL_Customer_Credit_Days: expected });
    });

    it("saves Supplier Credit Limit using the same numeric value as validation", async () =>
    {
        render(<MemoryRouter initialEntries={[ "/record?QString1=7" ]}><SupplierPage menu={menu} /></MemoryRouter>);
        fireEvent.change(screen.getByRole("textbox", { name: "Credit Limit", exact: true }), { target: { value: "0x10" } });
        fireEvent.click(screen.getByRole("button", { name: "Update", exact: true }));
        await waitFor(() => expect(fixture.saveSupplier).toHaveBeenCalledOnce());
        expect(fixture.saveSupplier.mock.calls[0]?.[0]).toMatchObject({ SL_ID: 7, SL_Supplier_Credit_Limit: 16 });
    });
});
