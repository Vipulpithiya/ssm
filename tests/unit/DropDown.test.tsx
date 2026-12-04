import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DropDown } from "@/Presentation/ModelComponents/DropDown/DropDown";

beforeEach(() =>
{
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
});
afterEach(() => vi.unstubAllGlobals());

it("forwards input blur for validation without changing the selected option", () =>
{
    const onBlur = vi.fn();
    const onChange = vi.fn();
    render(<DropDown id="type" label="Customer type" helperText="Choose a category." info="Used in reporting." options={[ { value: 7, text: "Retail" } ]}
        value={7} onBlur={onBlur} onChange={onChange} />);
    const input = screen.getByRole("combobox", { name: "Customer type" });
    expect(screen.getByText("Customer type")).toBeVisible();
    expect(input).toHaveAccessibleDescription("Choose a category. Used in reporting.");
    fireEvent.focus(input);
    fireEvent.blur(input);
    expect(onBlur).toHaveBeenCalledOnce();
    expect(onBlur.mock.calls[0]?.[0].target).toBe(input);
    expect(screen.getByText("Retail")).toBeVisible();
    expect(onChange).not.toHaveBeenCalled();
});

it("passes the selected option value through without coercing numeric text", async () =>
{
    vi.stubGlobal("ResizeObserver", class
    {
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
    });
    const onChange = vi.fn();
    render(<DropDown label="Code" options={[ { value: "007", text: "Customer code" }, { value: 7, text: "Record number" } ]}
        onChange={onChange} />);

    const input = screen.getByRole("combobox", { name: "Code" });
    fireEvent.mouseDown(input);
    fireEvent.click(await screen.findByText("Customer code"));
    expect(onChange).toHaveBeenLastCalledWith("007");

    fireEvent.mouseDown(input);
    fireEvent.click(await screen.findByText("Record number"));
    expect(onChange).toHaveBeenLastCalledWith(7);
});
