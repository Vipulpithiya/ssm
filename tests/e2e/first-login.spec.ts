import { expect, test } from "@playwright/test";

test("first login requires password change before menus or Home load", async ({ page }) =>
{
    await page.addInitScript(() =>
    {
        localStorage.removeItem("utclsdm.authentication.token");
        sessionStorage.removeItem("utclsdm.authentication.first-login-password");
    });
    let sessionCalls = 0;
    let menuCalls = 0;
    let passwordCalls = 0;
    const passwords: unknown[] = [];

    await page.route("https://api.ipify.org/**", async (route) => route.fulfill({ json: { ip: "203.0.113.10" } }));
    await page.route("https://api64.ipify.org/**", async (route) => route.fulfill({ json: { ip: "203.0.113.10" } }));
    await page.route("**/UTCLSDMAPI/api/Login/Page/Settings", async (route) => route.fulfill({ json: { tables: { Login_Page_Settings: [ { Login_Page_Narration: "Regular", Login_Page_Welcome_Text: "Welcome to UTCLSDM" } ] }, outputParameters: {} } }));
    await page.route("**/UTCLSDMAPI/api/Login/Brand/Settings", async (route) => route.fulfill({ json: { tables: { Brand_Settings: [ { Brand_Powered_By_Text: "Cradle Information Technologies Private Limited" } ] }, outputParameters: {} } }));
    await page.route("**/UTCLSDMAPI/api/Login/Authentication", async (route) => route.fulfill({ json: {
        success: true,
        token: "first-login-token",
        data: { outputParameters: {}, tables: { Login_Check: [ { ReturnVal: 2, ReturnMessage: "Password change required", Session_Login_ID: 100, Session_Branch_Code: 1 } ] } },
    } }));
    await page.route("**/UTCLSDMAPI/api/Login/Session/Initialize", async (route) =>
    {
        sessionCalls += 1;
        await route.fulfill({ json: { outputParameters: {}, tables: {
            Login_Session_Details: [ { Login_Display_Name: "Test User", Login_Branch_Code: 1, Login_Password_Changed_At: "2026-10-08T00:00:00Z" } ],
            Login_Branch_List: [ { Branch_Code: 1, Branch_Name: "Main", Tenant_Code: 10, Tenant_Name: "Tenant" } ],
        } } });
    });
    await page.route("**/UTCLSDMAPI/api/Login/Branch/Menu", async (route) =>
    {
        menuCalls += 1;
        await route.fulfill({ json: { outputParameters: {}, tables: { Login_Branch_Menus: [], Login_Branch_Menus_Actions: [] } } });
    });
    await page.route("**/UTCLSDMAPI/api/Home/Initialize", async (route) => route.fulfill({ json: { outputParameters: {}, tables: { Home_Page_User: [ { Login_Greeting: "Welcome", Login_Display_Name: "Test User" } ], Home_Page_Favorite_Menus: [] } } }));
    await page.route("**/UTCLSDMAPI/api/Home/Activity", async (route) => route.fulfill({ json: { outputParameters: {}, tables: { Home_Previous_Login: [], Home_Recent_Menus: [] } } }));
    await page.route("**/UTCLSDMAPI/api/Login/Change-Password/First-Login", async (route) =>
    {
        passwordCalls += 1;
        passwords.push(route.request().postDataJSON());
        expect(route.request().headers()["authorization"]).toBe("Bearer first-login-token");
        await route.fulfill({ json: { outputParameters: {}, tables: { Login_Change_Password: [ passwordCalls === 1
            ? { ReturnVal: 0, ReturnType: "E", ReturnMessage: "Current password is incorrect.|Retry" }
            : { ReturnVal: 1, ReturnType: "S", ReturnMessage: "Password changed.|USR001" } ] } } });
    });

    await page.goto("/UTCLSDM/login");
    const nativeLoginHeight = await page.getByRole("textbox", { name: "User name, email, or mobile number" }).evaluate((field) =>
        (field.closest(".ant-input-affix-wrapper") ?? field).getBoundingClientRect().height);
    await page.getByRole("textbox", { name: "User name, email, or mobile number" }).fill("test-user");
    await page.getByLabel("Password", { exact: true }).fill("tempPassword1");
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/first-login-change-password$/u);
    await expect(page.getByRole("heading", { name: "First Login – Change Password" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Set Your New Password" })).toBeVisible();
    await expect(page.getByText("Password Requirements")).toBeVisible();
    const requirements = page.locator(".account-page__requirements li");
    await expect(requirements).toHaveCount(6);
    for (const rule of await requirements.all())
    {
        await expect(rule).toHaveCSS("color", "rgb(179, 38, 30)");
        await expect(rule).not.toHaveClass(/account-page__rule--met/u);
    }
    const nativePasswordHeights = await page.locator(".account-page__password-form input").evaluateAll((fields) => fields.map((field) =>
        (field.closest(".ant-input-affix-wrapper") ?? field).getBoundingClientRect().height));
    expect(nativePasswordHeights).toHaveLength(3);
    expect(nativePasswordHeights.every((height) => Math.abs(height - nativeLoginHeight) < 2), `Login: ${nativeLoginHeight}; password fields: ${nativePasswordHeights.join(", ")}`).toBe(true);
    expect(menuCalls).toBe(0);
    expect(sessionCalls).toBe(0);

    await page.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByText("Enter your current password.")).toBeVisible();
    await expect(page.getByText("Enter a new password.")).toBeVisible();
    await expect(page.getByText("Confirm your new password.")).toBeVisible();
    await expect(page.locator(".account-page__password-form .form-field [aria-invalid='true']")).toHaveCount(3);
    expect(passwordCalls).toBe(0);

    // Rules turn green independently and return to red if the user removes a requirement.
    await page.getByLabel("New password", { exact: true }).fill("Abc");
    for (const index of [ 1, 2 ])
    {
        await expect(requirements.nth(index)).toHaveCSS("color", "rgb(33, 134, 83)");
    }
    for (const index of [ 0, 3, 4 ])
    {
        await expect(requirements.nth(index)).toHaveCSS("color", "rgb(179, 38, 30)");
    }
    await page.getByLabel("New password", { exact: true }).fill("NewPassword2!");
    for (const rule of (await requirements.all()).slice(0, 5))
    {
        await expect(rule).toHaveCSS("color", "rgb(33, 134, 83)");
    }
    await expect(requirements.nth(5)).toHaveCSS("color", "rgb(179, 38, 30)");
    await page.getByLabel("New password", { exact: true }).clear();
    for (const rule of await requirements.all())
    {
        await expect(rule).toHaveCSS("color", "rgb(179, 38, 30)");
    }

    await page.setViewportSize({ width: 390, height: 844 });
    const mobileLayout = await page.evaluate(() =>
    {
        const card = document.querySelector(".account-page__first-login-card")!.getBoundingClientRect();
        const submit = document.querySelector(".account-page__password-form button[type='submit']")!.getBoundingClientRect();
        const form = document.querySelector(".account-page__password-form")!.getBoundingClientRect();
        const passwordHeights = [...document.querySelectorAll(".account-page__password-form input")]
            .map((field) => (field.closest(".ant-input-affix-wrapper") ?? field).getBoundingClientRect().height);
        return {
            viewportWidth: document.documentElement.clientWidth,
            scrollWidth: document.documentElement.scrollWidth,
            centeredCard: Math.abs((card.left + card.right) / 2 - document.documentElement.clientWidth / 2),
            buttonWidthDifference: Math.abs(submit.width - form.width),
            buttonWithinForm: submit.left >= form.left && submit.right <= form.right,
            passwordHeights,
        };
    });
    expect(mobileLayout.scrollWidth).toBeLessThanOrEqual(mobileLayout.viewportWidth);
    expect(mobileLayout.centeredCard).toBeLessThan(5);
    expect(mobileLayout.buttonWidthDifference).toBeLessThan(2);
    expect(mobileLayout.buttonWithinForm).toBe(true);
    expect(mobileLayout.passwordHeights.every((height) => Math.abs(height - nativeLoginHeight) < 2)).toBe(true);
    await page.setViewportSize({ width: 1280, height: 720 });

    await page.getByLabel("Current password", { exact: true }).fill("tempPassword1");
    await page.getByLabel("New password", { exact: true }).fill("newPassword2!");
    await page.getByLabel("Confirm new password", { exact: true }).fill("differentPassword2");
    await page.getByRole("button", { name: "Change password" }).click();
    const mismatch = page.getByRole("alert").filter({ hasText: "The new passwords do not match." });
    await expect(mismatch).toBeVisible();
    await expect(mismatch).toHaveCount(1);
    await expect(page.locator(".account-page__password-form .form-field").nth(2).locator("[aria-invalid='true']")).toBeVisible();
    expect(passwordCalls).toBe(0);

    await page.getByLabel("Confirm new password", { exact: true }).fill("newPassword2!");
    await expect(page.getByText("The new passwords do not match.")).toHaveCount(0);
    const newPasswordField = page.locator(".form-field").filter({ has: page.getByLabel("New password", { exact: true }) });
    await newPasswordField.getByRole("button", { name: "Show", exact: true }).click();
    await expect(page.getByLabel("New password", { exact: true })).toHaveAttribute("type", "text");
    await newPasswordField.getByRole("button", { name: "Hide", exact: true }).click();
    await expect(page.getByLabel("New password", { exact: true })).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByRole("dialog", { name: "Current password is incorrect.", exact: true })).toBeVisible();
    await expect(page.getByRole("dialog").locator("strong.operation-dialog__value")).toHaveText("Retry");
    await page.getByRole("dialog").getByRole("button", { name: "OK" }).click();
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByRole("dialog", { name: "Password changed.", exact: true })).toBeVisible();
    await expect(page.getByRole("dialog").locator("strong.operation-dialog__value")).toHaveText("USR001");
    expect(sessionCalls).toBe(0);
    expect(menuCalls).toBe(0);
    await expect(page).toHaveURL(/\/first-login-change-password$/u);
    await page.getByRole("dialog").getByRole("button", { name: "OK" }).click();
    await expect(page).toHaveURL(/\/UTCLSDM\/?$/u);
    await expect(page.locator(".home-dashboard__hero-title")).toContainText(/Welcome\s+Test User/iu);
    expect(passwordCalls).toBe(2);
    expect(passwords).toEqual([ { Login_Current_Password: "tempPassword1", Login_New_Password: "newPassword2!" }, { Login_Current_Password: "tempPassword1", Login_New_Password: "newPassword2!" } ]);
    expect(menuCalls).toBe(1);
    expect(sessionCalls).toBeGreaterThanOrEqual(1);
});
