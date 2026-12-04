import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ThemeProvider, useTheme } from "@/Presentation/Theme/Index";

function ThemeProbe(): React.JSX.Element
{
    const { theme, toggleTheme } = useTheme();
    return <button type="button" onClick={toggleTheme}>{theme}</button>;
}

describe("ThemeProvider", () =>
{
    it("defaults to light and persists explicit dark selection", () =>
    {
        render(<ThemeProvider><ThemeProbe /></ThemeProvider>);
        expect(screen.getByRole("button", { name: "light" })).toBeInTheDocument();
        expect(document.documentElement).toHaveAttribute("data-theme", "light");

        fireEvent.click(screen.getByRole("button", { name: "light" }));

        expect(screen.getByRole("button", { name: "dark" })).toBeInTheDocument();
        expect(document.documentElement).toHaveAttribute("data-theme", "dark");
        expect(localStorage.getItem("utclsdm.appearance.theme")).toBe("dark");
    });
});
