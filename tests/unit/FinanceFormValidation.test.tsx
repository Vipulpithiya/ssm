import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StrictMode, type PropsWithChildren } from "react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { MenuNode } from "@/Domain/Navigation/Menu";
import { CashPage } from "@/Presentation/Pages/Masters/Finance/CashPage";
import { GeneralLedgerPage } from "@/Presentation/Pages/Masters/Finance/GeneralLedgerPage";

const save = vi.hoisted(() => vi.fn());
vi.mock("@/Application/Finance/UseCash", () => ({
    useCashDetails: () => ({}),
    useCashSave: () => ({ mutateAsync: save, isPending: false }),
}));
vi.mock("@/Application/Finance/UseGeneralLedger", () => ({
    useGeneralLedgerDetails: () => ({}),
    useFinanceActiveGroups: () => ({ data: [ { Col1: 7, Col2: "Assets" } ], isPending: false }),
    useGeneralLedgerSave: () => ({ mutateAsync: save, isPending: false }),
}));
vi.mock("@/Presentation/Pages/Shared/ScreenPage", () => ({
    ScreenPage: ({ children }: PropsWithChildren) => <main>{children}</main>,
}));
vi.mock("@/Presentation/ModelComponents/AppControls", () => ({
    Button: ({ children, type, disabled, onClick }: PropsWithChildren<{ type?: "button" | "submit"; disabled?: boolean; onClick?: () => void }>) => <button type={type} disabled={disabled} onClick={onClick}>{children}</button>,
    TextBox: ({ label, value, error, onChange }: { label: string; value: string; error?: string; onChange: (value: string) => void }) => <label>{label}<input value={value} onChange={(event) => onChange(event.target.value)} />{error && <span role="alert">{error}</span>}</label>,
    DropDown: ({ label, value, error, onChange }: { label: string; value: number | null; error?: string; onChange: (value: string | number | null) => void }) => <label>{label}<select value={value ?? ""} onChange={(event) => onChange(event.target.value || null)}><option value="">Select</option><option value="7">Assets</option></select>{error && <span role="alert">{error}</span>}</label>,
    CheckBox: () => null,
    Message: () => null,
    PageLoader: () => null,
    showOperationResult: vi.fn(),
}));

const menu: MenuNode = { code: "010901", name: "Finance", description: null, parentCode: null, icon: null, sortOrder: null, isLastLevel: true, actions: [], children: [] };

describe("Finance validation in React StrictMode", () =>
{
    it("blocks unchanged Cash submissions and revalidates after a failed save", async () =>
    {
        save.mockReset().mockRejectedValueOnce(new Error("Save failed"));
        render(<StrictMode><MemoryRouter><CashPage menu={menu} /></MemoryRouter></StrictMode>);
        const submit = screen.getByRole("button", { name: "Save" });
        expect(submit).toBeDisabled();
        fireEvent.click(submit);
        expect(save).not.toHaveBeenCalled();
        const name = screen.getByRole("textbox", { name: /Cash Name/u });
        fireEvent.change(name, { target: { value: "Office Cash" } });
        expect(submit).toBeEnabled();
        fireEvent.click(submit);
        await waitFor(() => expect(save).toHaveBeenCalledOnce());
        expect(name).toHaveValue("Office Cash");
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
        fireEvent.change(name, { target: { value: " " } });
        expect(screen.getByText("Cash Name is required.")).toBeInTheDocument();
        expect(submit).toBeDisabled();
        fireEvent.change(name, { target: { value: "Corrected Cash" } });
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
        expect(submit).toBeEnabled();
        expect(save).toHaveBeenCalledOnce();
    });

    it("revalidates GL name and group independently after an invalid submit", () =>
    {
        save.mockReset();
        render(<StrictMode><MemoryRouter><GeneralLedgerPage menu={menu} /></MemoryRouter></StrictMode>);
        const name = screen.getByRole("textbox", { name: /GL Name/u });
        const submit = screen.getByRole("button", { name: "Save" });
        expect(submit).toBeDisabled();
        fireEvent.change(name, { target: { value: "Office Ledger" } });
        fireEvent.click(submit);
        expect(screen.getByText("Group selection is required.")).toBeInTheDocument();
        fireEvent.change(name, { target: { value: "" } });
        expect(screen.getByText("GL Name is required.")).toBeInTheDocument();
        expect(screen.getByText("Group selection is required.")).toBeInTheDocument();
        fireEvent.change(name, { target: { value: "Office Ledger" } });
        expect(screen.queryByText("GL Name is required.")).not.toBeInTheDocument();
        expect(screen.getByText("Group selection is required.")).toBeInTheDocument();
        fireEvent.change(screen.getByRole("combobox"), { target: { value: "7" } });
        expect(name).toHaveValue("Office Ledger");
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
        fireEvent.change(name, { target: { value: "" } });
        expect(screen.getByText("GL Name is required.")).toBeInTheDocument();
        expect(screen.getByRole("combobox")).toHaveValue("7");
        expect(save).not.toHaveBeenCalled();
    });
});
