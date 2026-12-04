import { expect, test } from "@playwright/test";

const user = process.env["UTCL_E2E_USER"];
const password = process.env["UTCL_E2E_PASSWORD"];

test("live UTCLSDMAPI Login initializes session/menu and signs out without refresh", async ({ page }) =>
{
    test.skip(!user || !password, "Set UTCL_E2E_USER and UTCL_E2E_PASSWORD to run the live authentication regression.");

    await page.addInitScript(() => localStorage.removeItem("utclsdm.authentication.token"));
    await page.goto("/UTCLSDM/login");

    await page.getByRole("textbox", { name: "User name, email, or mobile number" }).fill(user!);
    await page.getByLabel("Password", { exact: true }).fill(password!);

    const sessionResponse = page.waitForResponse((response) => response.url().includes("/UTCLSDMAPI/api/Login/Session/Initialize") && response.status() === 200);
    const menuResponse = page.waitForResponse((response) => response.url().includes("/UTCLSDMAPI/api/Login/Branch/Menu") && response.status() === 200);
    await page.getByRole("button", { name: "Sign in" }).click();

    await Promise.all([ sessionResponse, menuResponse ]);
    await expect(page.getByRole("button", { name: "Open account menu" })).toBeVisible({ timeout: 30_000 });

    await page.getByRole("button", { name: "Open account menu" }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login$/u);
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
});
