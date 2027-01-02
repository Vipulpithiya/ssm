import { expect, test } from "@playwright/test";

const publicBrand = {
    outputParameters: {},
    tables: {
        Brand_Settings: [ {
            Brand_Footer_Left_Text: "Designed with ❤️ by Cradle Information Technologies Private Limited",
            Brand_Footer_Logo: null,
            Brand_Footer_Right_Text: "© 2026 All Rights Reserved.",
            Brand_Powered_By_Logo: null,
            Brand_Powered_By_Text: "Cradle Information Technologies Private Limited",
        } ],
    },
};

const publicPage = {
    outputParameters: {},
    tables: {
        Login_Page_Settings: [ {
            Login_Page_Left_Image: null,
            Login_Page_Narration: "Regular",
            Login_Page_Right_Image: null,
            Login_Page_Welcome_Text: "Welcome to UTCLSDM",
        } ],
    },
};

const initializedSession = {
    outputParameters: {},
    tables: {
        Login_Branch_List: [
            { Branch_Code: 1, Branch_Name: "Main Branch", Tenant_Code: 10, Tenant_Name: "Tenant A" },
            { Branch_Code: 2, Branch_Name: "Second Branch", Tenant_Code: 10, Tenant_Name: "Tenant A" },
        ],
        Login_Session_Details: [ {
            Login_Branch_Code: 1,
            Login_Display_Name: "Test User",
            Login_EMP_Code: "EMP001",
            Login_Password_Changed_At: "2026-10-01T00:00:00Z",
            Login_Profile_Pic: null,
        } ],
    },
};

const menuResponse = {
    outputParameters: {},
    tables: {
        Login_Branch_Menus: [
            { Menu_Code: "01", Menu_Description: null, Menu_Icon: null, Menu_Is_Last_Level: false, Menu_Name: "Masters", Menu_Parent_Code: null, Menu_Sort_Order: "1" },
            { Menu_Code: "0101", Menu_Description: null, Menu_Icon: "HomeIcon", Menu_Is_Last_Level: false, Menu_Name: "Inventory", Menu_Parent_Code: "01", Menu_Sort_Order: "1" },
            { Menu_Code: "010105", Menu_Description: "UOM maintenance from API.", Menu_Icon: null, Menu_Is_Last_Level: true, Menu_Name: "UOM", Menu_Parent_Code: "0101", Menu_Sort_Order: "1" },
            { Menu_Code: "710103", Menu_Description: null, Menu_Icon: null, Menu_Is_Last_Level: true, Menu_Name: "Branch", Menu_Parent_Code: null, Menu_Sort_Order: "2" },
            { Menu_Code: "010907", Menu_Description: null, Menu_Icon: null, Menu_Is_Last_Level: true, Menu_Name: "Cash/Petty Cash", Menu_Parent_Code: null, Menu_Sort_Order: "3" },
        ],
        Login_Branch_Menus_Actions: [
            { Action_Code: "01", Action_Name: "New", Action_Icon: "SaveIcon", Menu_Action_Route: "Masters/Inventory/UOM?QString1=0", Menu_Code: "010105" },
            { Action_Code: "02", Action_Name: "Edit", Menu_Action_Route: "DataGrid?QString=010105-02", Menu_Code: "010105" },
            { Action_Code: "03", Action_Name: "Delete", Menu_Action_Route: "DataGrid?QString=010105-03", Menu_Code: "010105" },
            { Action_Code: "04", Action_Name: "View", Menu_Action_Route: "DataGrid?QString=010105-04", Menu_Code: "010105" },
            { Action_Code: "01", Action_Name: "New", Menu_Action_Route: "Administration/Organization/Branch?QString1=0", Menu_Code: "710103" },
            { Action_Code: "02", Action_Name: "Edit", Menu_Action_Route: "DataGrid?QString=710103-02", Menu_Code: "710103" },
            { Action_Code: "03", Action_Name: "Delete", Menu_Action_Route: "DataGrid?QString=710103-03", Menu_Code: "710103" },
            { Action_Code: "04", Action_Name: "View", Menu_Action_Route: "DataGrid?QString=710103-04", Menu_Code: "710103" },
            { Action_Code: "01", Action_Name: "New", Action_Icon: "e-icons e-plus", Menu_Action_Route: "Masters/Finance/BankCash?QString1=0&QString2=2001", Menu_Code: "010907" },
            { Action_Code: "02", Action_Name: "Edit", Action_Icon: "e-icons e-edit", Menu_Action_Route: "DataGrid?QString=010907-02", Menu_Code: "010907" },
            { Action_Code: "03", Action_Name: "Delete", Action_Icon: "e-icons e-trash", Menu_Action_Route: "DataGrid?QString=010907-03", Menu_Code: "010907" },
            { Action_Code: "04", Action_Name: "View", Action_Icon: "e-icons e-eye", Menu_Action_Route: "DataGrid?QString=010907-04", Menu_Code: "010907" },
        ],
    },
};

const homeInitialize = { outputParameters: {}, tables: {
    Home_Page_User: [ { Login_Greeting: "Good morning", Login_Display_Name: "Test User", Login_Email: "test@example.com", Login_Mobile_No: "1234567890" } ],
    Home_Page_Favorite_Menus: [ { Login_Favorite_Menu_Code: "010105", Login_Favorite_Sort_Order: 1, Menu_Name: "UOM", Menu_Parent_Path: "Masters / Inventory", Menu_Icon: "SaveIcon" } ],
} };

const homeActivity = { outputParameters: {}, tables: {
    Home_Previous_Login: [ { Login_At: "2026-10-05T14:00:00Z", Login_IP: "203.0.113.10", Login_Device: "Chrome" } ],
    Home_Recent_Menus: [ { Login_Recent_Menu_Code: "010105", Login_Recent_Last_Opened_At: "2026-10-07T12:00:00Z", Menu_Name: "UOM", Menu_Parent_Path: "Masters / Inventory", Menu_Icon: "SaveIcon" } ],
} };

test("complete frontend auth lifecycle remains stable without refresh", async ({ baseURL, context, page }) =>
{
    // Keep the full session journey in one test on slower hosted runners.
    test.setTimeout(60_000);
    await context.grantPermissions([ "geolocation" ], { origin: baseURL });
    await context.setGeolocation({ accuracy: 10, latitude: 17.385, longitude: 78.4867 });
    const browserErrors: string[] = [];
    page.on("pageerror", (error) => browserErrors.push(error.message));
    await page.route("https://api.bigdatacloud.net/data/reverse-geocode-client**", route => route.fulfill({ json: {
        locality: "Hyderabad", city: "Hyderabad", principalSubdivision: "Telangana", countryName: "India", lookupSource: "coordinates",
    } }));
    await page.addInitScript(() =>
    {
        const resetMarker = "utclsdm.e2e.authentication-reset";
        if (sessionStorage.getItem(resetMarker) !== "1")
        {
            localStorage.removeItem("utclsdm.authentication.token");
            sessionStorage.setItem(resetMarker, "1");
        }
    });

    let brandRequests = 0;
    let loginRequests = 0;
    let sessionRequests = 0;
    let menuRequests = 0;
    let homeRequests = 0;
    let firstMenuCompleted = false;
    let homeStartedBeforeMenuCompleted = false;
    let branchSwitchRequests = 0;
    let recentMenuRequests = 0;
    let passwordChangeRequests = 0;
    let recentMenuPayload: unknown;
    let loginPayload: Record<string, unknown> | null = null;

    const signInGate = Promise.withResolvers<void>();
    const sessionGate = Promise.withResolvers<void>();
    const menuGate = Promise.withResolvers<void>();
    const homeGate = Promise.withResolvers<void>();
    const homeModuleGate = Promise.withResolvers<void>();
    await page.route("**/assets/HomePage-*.js", async (route) =>
    {
        await homeModuleGate.promise;
        await route.continue();
    });

    await page.route("https://api.ipify.org/**", async (route) => route.fulfill({ json: { ip: "203.0.113.10" } }));
    await page.route("https://api64.ipify.org/**", async (route) => route.fulfill({ json: { ip: "203.0.113.10" } }));
    await page.route("**/TESTAPI/api/Login/Page/Settings", async (route) => route.fulfill({ json: publicPage }));
    await page.route("**/TESTAPI/api/Login/Brand/Settings", async (route) =>
    {
        brandRequests += 1;
        await route.fulfill({ json: publicBrand });
    });
    await page.route("**/TESTAPI/api/Login/Authentication", async (route) =>
    {
        loginRequests += 1;
        loginPayload = route.request().postDataJSON() as Record<string, unknown>;
        await signInGate.promise;
        await route.fulfill({
            json: {
                data: {
                    outputParameters: { ReturnMessage: "Login successful.", ReturnVal: 1 },
                    tables: { Login_Check: [ { ReturnMessage: "Login successful.", ReturnVal: 1, Session_Branch_Code: 1, Session_Login_ID: 100, Session_Tenant_Code: 10 } ] },
                },
                expiresInMinutes: 20,
                success: true,
                token: "initial-token",
                tokenType: "Bearer",
            },
        });
    });
    await page.route("**/TESTAPI/api/Login/Session/Initialize", async (route) =>
    {
        sessionRequests += 1;
        if (sessionRequests === 1) await sessionGate.promise;
        const authorization = route.request().headers()["authorization"] ?? "";
        if (authorization === "Bearer wrong-branch-token")
        {
            // A live 200 response can still contain the user's original default branch.
            await route.fulfill({ json: initializedSession });
            return;
        }

        if (authorization === "Bearer good-branch-token")
        {
            await route.fulfill({ json: { ...initializedSession, tables: {
                ...initializedSession.tables,
                Login_Session_Details: [ { ...initializedSession.tables.Login_Session_Details[0], Login_Branch_Code: 2 } ],
            } } });
            return;
        }

        await route.fulfill({ json: initializedSession });
    });
    await page.route("**/TESTAPI/api/Login/Branch/Menu", async (route) =>
    {
        menuRequests += 1;
        if (menuRequests === 1)
        {
            // Home data must begin while authorized menu loading is still in flight.
            await menuGate.promise;
        }
        const branchTwo = route.request().headers()["authorization"] === "Bearer good-branch-token";
        await route.fulfill({ json: branchTwo ? { ...menuResponse, tables: {
            Login_Branch_Menus: menuResponse.tables.Login_Branch_Menus.filter((menu) => menu.Menu_Code === "710103"),
            Login_Branch_Menus_Actions: menuResponse.tables.Login_Branch_Menus_Actions.filter((action) => action.Menu_Code === "710103"),
        } } : menuResponse });
        if (menuRequests === 1) firstMenuCompleted = true;
    });
    await page.route("**/TESTAPI/api/Login/Branch/Switch", async (route) =>
    {
        branchSwitchRequests += 1;
        await route.fulfill({
            json: {
                data: {
                    outputParameters: { ReturnMessage: "Branch switched.", ReturnVal: 1 },
                    tables: { Login_Branch_Switch: [ { ReturnMessage: "Branch switched.", ReturnVal: 1, Session_Branch_Code: 2, Session_Tenant_Code: 10 } ] },
                },
                success: true,
                token: branchSwitchRequests === 1 ? "wrong-branch-token" : "good-branch-token",
                tokenType: "Bearer",
            },
        });
    });
    await page.route("**/TESTAPI/api/Home/Initialize", async (route) =>
    {
        homeRequests += 1;
        if (!firstMenuCompleted) homeStartedBeforeMenuCompleted = true;
        if (homeRequests === 1) await homeGate.promise;
        await route.fulfill({ json: homeInitialize });
    });
    await page.route("**/TESTAPI/api/Home/Activity", async (route) =>
    {
        if (!firstMenuCompleted) homeStartedBeforeMenuCompleted = true;
        await route.fulfill({ json: homeActivity });
    });
    await page.route("**/TESTAPI/api/Profile/Recent-Menus/Update", async (route) =>
    {
        recentMenuRequests += 1;
        recentMenuPayload = route.request().postDataJSON();
        expect(route.request().headers()["authorization"]).toBe("Bearer initial-token");
        await route.fulfill({ json: { tables: { Login_Menu_Recent_Update: [ { ReturnVal: 1, ReturnMessage: "Updated" } ] }, outputParameters: {} } });
    });
    await page.route("**/TESTAPI/api/Profile/Change-Password", async (route) =>
    {
        passwordChangeRequests += 1;
        expect(route.request().headers()["authorization"]).toBe("Bearer good-branch-token");
        expect(route.request().postDataJSON()).toEqual({ Login_Current_Password: "oldPassword1", Login_New_Password: "NewPassword2!" });
        await route.fulfill({ json: { tables: { Login_Change_Password: [ passwordChangeRequests === 1
            ? { ReturnVal: 0, ReturnMessage: "Current password is incorrect." }
            : { ReturnVal: 1, ReturnMessage: "Password changed successfully." } ] }, outputParameters: {} } });
    });
    await page.route("**/TESTAPI/api/Profile/Details", async (route) => route.fulfill({
        json: { tables: { Profile_Details: [ {
            Login_User_Name: "test-user", Login_Display_Name: "Test User", Login_Email: "test@example.com",
            Login_Mobile_No: "1234567890", Login_Profile_Pic: null,
        } ] }, outputParameters: {} },
    }));

    // The test token is synthetic and must never be sent to live UTCLSDMAPI.
    // Mock both Grid endpoints so synthetic test credentials cannot reach live UTCLSDMAPI.
    await page.route("**/TESTAPI/api/System/DataGrid/Initialize", async (route) => route.fulfill({
        status: 403,
        json: { success: false, error: "This Grid initialization is not authorized for the branch." },
    }));
    await page.route("**/TESTAPI/api/System/DataGrid/Execute", async (route) => route.fulfill({
        status: 403,
        json: { success: false, error: "This Grid query is not authorized for the branch." },
    }));
    await page.goto("/UTCLSDM/login");
    await page.waitForFunction(() => sessionStorage.getItem("utclsdm.public.login-content.v2") !== null);
    await page.reload();
    await page.getByRole("textbox", { name: "User name, email, or mobile number" }).fill("test-user");
    await page.getByLabel("Password", { exact: true }).fill("password123");
    const form = page.getByRole("form", { name: "Sign in" });
    const signIn = form.getByRole("button", { name: "Sign in", exact: true });
    const signInProgress = signIn.locator('[data-icon="loading"]');
    const fullscreenSpinner = page.locator('[data-platform-loading="fullscreen"] [aria-busy="true"]');
    try
    {
        await signIn.click();
        await expect(signInProgress).toBeVisible();
        await expect(signIn).toBeDisabled();
        await expect(form).toBeVisible();
        await expect(fullscreenSpinner).toBeVisible();
        await expect(fullscreenSpinner).toHaveText("Signing in…");
        await expect(fullscreenSpinner).toHaveCSS("position", "fixed");
        expect(await fullscreenSpinner.evaluate((element) =>
        {
            const bounds = element.getBoundingClientRect();
            return bounds.top === 0 && bounds.left === 0
                && bounds.width === window.innerWidth && bounds.height === window.innerHeight;
        })).toBe(true);

        signInGate.resolve();
        await expect.poll(() => sessionRequests).toBe(1);
        await expect(signInProgress).toBeVisible();
        await expect(fullscreenSpinner).toBeVisible();
        sessionGate.resolve();
        await expect.poll(() => menuRequests).toBe(1);
        await expect.poll(() => homeStartedBeforeMenuCompleted).toBe(true);
        await expect(form).toBeVisible();
        await expect(signInProgress).toBeVisible();
        await expect(fullscreenSpinner).toBeVisible();

        const menuResponse = page.waitForResponse("**/TESTAPI/api/Login/Branch/Menu");
        menuGate.resolve();
        await (await menuResponse).finished();
        await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
        await expect(page).toHaveURL(/\/login$/u);
        await expect(signInProgress).toBeVisible();
        await expect(fullscreenSpinner).toBeVisible();

        const homeModule = page.waitForRequest("**/assets/HomePage-*.js");
        homeGate.resolve();
        await homeModule;
        await expect(form).toBeVisible();
        await expect(signInProgress).toBeVisible();
        await expect(fullscreenSpinner).toBeVisible();
    }
    finally
    {
        signInGate.resolve();
        sessionGate.resolve();
        menuGate.resolve();
        homeGate.resolve();
        homeModuleGate.resolve();
    }

    await expect.poll(() => page.evaluate(() => localStorage.getItem("utclsdm.authentication.token"))).toBe("initial-token");
    await expect.poll(() => sessionRequests).toBe(1);
    await expect(page).toHaveURL(/\/UTCLSDM\/?$/u);
    await expect(page.getByRole("button", { name: "Open account menu" })).toBeVisible();
    await expect(page.getByText("Signing in…", { exact: true })).toHaveCount(0);
    await expect(page.locator(".home-dashboard__hero-title")).toContainText(/Good morning\s+Test User/iu);
    await expect(page.locator(".home-dashboard__item-sub").first()).toHaveText("Masters / Inventory");
    await expect(page.locator(".home-dashboard__item-sub").first()).not.toContainText("›");
    await expect(page.locator('.home-dashboard__item-icon-box [data-icon-name="SaveIcon"] svg').first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Recent Open Menus" })).toBeVisible();
    await expect(page.locator(".home-dashboard__item-time").first()).not.toBeEmpty();
    expect(loginRequests).toBe(1);
    expect(sessionRequests).toBe(1);
    expect(menuRequests).toBe(1);
    expect(homeRequests).toBe(1);
    expect(homeStartedBeforeMenuCompleted).toBe(true);
    expect(brandRequests).toBe(1);
    expect(loginPayload).toMatchObject({
        Login_Accuracy: 10,
        Login_IP: "203.0.113.10",
        Login_Latitude: 17.385,
        Login_Longitude: 78.4867,
        Login_Location: "Hyderabad, Telangana, India",
        Login_Password: "password123",
        Login_User: "test-user",
    });
    expect(typeof loginPayload?.["Login_Device"]).toBe("string");

    const navigationButton = page.getByRole("button", { name: "Toggle navigation" });
    const navigation = page.getByRole("navigation", { name: "Application navigation" });
    await navigationButton.click();
    await expect(navigationButton).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("textbox", { name: "Search menu" })).toHaveCount(0);
    await navigation.getByRole("menuitem", { name: "Masters", exact: true }).hover();
    await expect(page.getByRole("menuitem", { name: "Inventory", exact: true })).toBeVisible();
    await navigationButton.click();

    await page.setViewportSize({ height: 844, width: 390 });
    await expect(navigationButton).toHaveAttribute("aria-expanded", "false");
    await navigationButton.press("Enter");
    const navigationDrawer = page.getByRole("dialog", { name: "Navigation", exact: true });
    await navigationDrawer.getByRole("textbox", { name: "Search menu" }).fill("UOM");
    await expect(navigationDrawer.getByText("Search menu", { exact: true })).toHaveCount(0);
    await expect(navigationDrawer.getByRole("menuitem", { name: "UOM", exact: true })).toBeVisible();
    await expect(navigationDrawer.getByRole("menuitem", { name: "Cash/Petty Cash", exact: true })).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(navigationDrawer).toBeHidden();
    await expect(navigationButton).toBeFocused();
    await navigationButton.click();
    await navigationDrawer.getByRole("button", { name: "Close navigation" }).click();
    await expect(navigationDrawer).toBeHidden();
    await page.setViewportSize({ height: 720, width: 1280 });

    await page.getByText("Masters", { exact: true }).click();
    await page.getByText("Inventory", { exact: true }).click();
    await expect(page.locator('.navigation-menu [data-icon-name="HomeIcon"] svg')).toBeVisible();
    await page.getByRole("navigation", { name: "Application navigation" }).getByText("UOM", { exact: true }).click();
    await expect(page).toHaveURL(/\/Masters\/Inventory\/UOM\?QString1=0$/u);
    await expect.poll(() => recentMenuRequests).toBe(1);
    expect(recentMenuPayload).toEqual({ Menu_Code: "010105" });
    await expect(page.locator(".application-header__title")).toHaveText("UOM");
    const toolbar = page.getByRole("toolbar", { name: "Screen actions" });
    await expect(toolbar.getByRole("button")).toHaveText([ "New", "Edit", "Delete", "View" ]);
    await expect(page.getByRole("button", { name: "New" }).locator('[data-icon-name="SaveIcon"] svg')).toBeVisible();
    await expect(page.getByRole("button", { name: "Edit" }).locator("svg")).toBeVisible();
    await expect(page.getByRole("heading", { name: "New UOM", exact: true })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "UOM Name", exact: true })).toHaveValue("");
    await expect(page.getByRole("button", { name: "Save", exact: true })).toBeDisabled();

    const toolbarBounds = await toolbar.boundingBox();
    const lastActionBounds = await page.getByRole("button", { name: "View" }).boundingBox();
    expect(toolbarBounds).not.toBeNull();
    expect(lastActionBounds).not.toBeNull();
    expect(toolbarBounds!.x + toolbarBounds!.width - (lastActionBounds!.x + lastActionBounds!.width)).toBeLessThan(24);

    await expect(page.getByRole("button", { name: "New" })).toBeVisible();
    await page.getByRole("button", { name: "New" }).click();
    await expect(page).toHaveURL(/\/Masters\/Inventory\/UOM\?QString1=0$/u);
    await expect(page.locator(".application-header__title")).toHaveText("UOM");
    await expect(page.getByRole("heading", { name: "New UOM", exact: true })).toBeVisible();

    await page.reload();
    await expect(page).toHaveURL(/\/Masters\/Inventory\/UOM\?QString1=0$/u);
    await expect(page.locator(".application-header__title")).toHaveText("UOM");
    await expect(page.getByRole("button", { name: "New" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "New UOM", exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Edit" }).click();
    await expect(page).toHaveURL(/\/DataGrid\?QString=010105-02$/u);
    await expect(page.locator(".application-header__title")).toHaveText("UOM");
    await expect(page.getByText(/Unable to load Data Grid from UTCLSDMAPI/u)).toBeVisible();

    await page.getByRole("navigation", { name: "Application navigation" }).getByText("Cash/Petty Cash", { exact: true }).click();
    await expect(page).toHaveURL(/\/Masters\/Finance\/BankCash\?QString1=0&QString2=2001$/u);
    await expect(page.locator(".application-header__title")).toHaveText("Cash/Petty Cash");
    await expect(page.locator(".common-toolbar button")).toHaveText([ "New", "Edit", "Delete", "View" ]);
    await expect(page.getByRole("heading", { name: "New Bank Account" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Bank Name", exact: true })).toHaveValue("");
    await page.reload();
    await expect(page.locator(".common-toolbar button")).toHaveText([ "New", "Edit", "Delete", "View" ]);
    await expect(page.getByRole("heading", { name: "New Bank Account" })).toBeVisible();
    await page.getByRole("button", { name: "View", exact: true }).click();
    await expect(page).toHaveURL(/\/DataGrid\?QString=010907-04$/u);
    await expect(page.getByText(/Unable to load Data Grid from UTCLSDMAPI/u)).toBeVisible();
    await expect(page.locator(".common-toolbar button")).toHaveText([ "New", "Edit", "Delete", "View" ]);

    await page.getByRole("button", { name: "Go to Home" }).click();
    await expect(page).toHaveURL(/\/UTCLSDM\/?$/u);
    await expect(page.locator(".home-dashboard__hero-title")).toContainText(/Good morning\s+Test User/iu);

    await page.getByRole("button", { name: "Change current branch" }).click();
    await page.getByRole("menuitem", { name: /Second Branch/u }).click();
    await expect(page.getByText(/UTCLSDMAPI returned branch 1 after selecting branch 2/u)).toBeVisible();
    expect(branchSwitchRequests).toBe(1);
    expect(sessionRequests).toBe(4);
    await expect(page.getByRole("button", { name: "Change current branch" })).toHaveAttribute("title", "Main Branch");
    expect(await page.evaluate(() => localStorage.getItem("utclsdm.authentication.token"))).toBe("initial-token");

    await page.getByRole("button", { name: "Change current branch" }).click();
    await page.getByRole("menuitem", { name: /Second Branch/u }).click();
    await expect(page.getByRole("button", { name: "Change current branch" })).toHaveAttribute("title", "Second Branch");
    await expect(page).toHaveURL(/\/UTCLSDM\/?$/u);
    await expect.poll(() => menuRequests).toBeGreaterThanOrEqual(2);
    expect(await page.evaluate(() => localStorage.getItem("utclsdm.authentication.token"))).toBe("good-branch-token");
    await expect(page.getByRole("navigation", { name: "Application navigation" }).getByText("UOM", { exact: true })).toHaveCount(0);

    await page.getByRole("button", { name: "Open account menu" }).click();
    await expect(page.getByRole("menu", { name: "Account" }).getByRole("menuitem")).toHaveText([
        "Full screen", "Profile", "Favorite Menus", "Change Password", "Preferences", "Login Activity", "Help", "Support", "About", "Logout",
    ]);
    await expect(page.getByRole("separator")).toHaveCount(4);
    await page.getByRole("menuitem", { name: "Change Password" }).click();
    await expect(page.getByText("Password Requirements")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Change Password", exact: true })).toBeVisible();
    const pageCard = await page.evaluate(() =>
    {
        const card = document.querySelector(".screen-page--card")!.getBoundingClientRect();
        const content = document.querySelector(".application-shell__content")!.getBoundingClientRect();
        const [ fields, rules ] = [ ...document.querySelectorAll(".account-page__panel") ].map((panel) => panel.getBoundingClientRect());
        return {
            horizontalOffset: Math.abs((card.left + card.right) / 2 - (content.left + content.right) / 2),
            unusedHeight: content.height - card.height,
            sideBySide: fields!.right < rules!.left && Math.abs(fields!.top - rules!.top) < 2,
        };
    });
    expect(pageCard.horizontalOffset).toBeLessThan(12);
    expect(pageCard.unusedHeight).toBeLessThan(50);
    expect(pageCard.sideBySide).toBe(true);
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page).toHaveURL(/\/profile$/u);
    expect(passwordChangeRequests).toBe(0);
    await page.getByRole("button", { name: "Open account menu" }).click();
    await page.getByRole("menuitem", { name: "Change Password" }).click();
    const currentPassword = page.getByLabel("Current password", { exact: true });
    const newPassword = page.getByLabel("New password", { exact: true });
    await currentPassword.fill("oldPassword1");
    await newPassword.fill("weakpass");
    await page.getByLabel("Confirm new password", { exact: true }).fill("weakpass");
    await page.getByRole("button", { name: "Change password" }).click();
    const passwordError = "Your new password does not meet all the requirements.";
    await expect(page.getByRole("alert").filter({ hasText: passwordError })).toBeVisible();
    await expect(newPassword).toHaveAttribute("aria-invalid", "true");
    await expect(newPassword).toHaveAccessibleDescription(passwordError);
    expect(passwordChangeRequests).toBe(0);
    await newPassword.fill("NewPassword2!");
    await page.getByLabel("Confirm new password", { exact: true }).fill("NewPassword2!");
    await expect(page.locator(".account-page__password-form [aria-invalid='true']")).toHaveCount(0);
    const currentPasswordField = page.locator(".form-field").filter({ has: currentPassword });
    const show = currentPasswordField.getByRole("button", { name: "Show", exact: true });
    await expect(show).toBeVisible();
    const toggle = (await show.boundingBox())!;
    const control = (await currentPasswordField.locator(".ant-input-affix-wrapper").boundingBox())!;
    expect(Math.abs(toggle.y + toggle.height / 2 - control.y - control.height / 2)).toBeLessThan(6);
    expect(toggle.x >= control.x && toggle.x + toggle.width <= control.x + control.width).toBe(true);
    await show.press("Space");
    await expect(currentPassword).toHaveAttribute("type", "text");
    await currentPasswordField.getByRole("button", { name: "Hide", exact: true }).press("Enter");
    await expect(currentPassword).toHaveAttribute("type", "password");
    await page.setViewportSize({ height: 844, width: 390 });
    const mobileActions = await page.locator(".account-page__form-actions > button").evaluateAll((buttons) => buttons.map((button) =>
    {
        const rect = button.getBoundingClientRect();
        return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width };
    }));
    expect(mobileActions).toHaveLength(2);
    expect(Math.abs(mobileActions[0].width - mobileActions[1].width)).toBeLessThan(2);
    expect(Math.abs(mobileActions[0].top - mobileActions[1].top)).toBeLessThan(2);
    expect(mobileActions[0].right).toBeLessThan(mobileActions[1].left);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await page.setViewportSize({ height: 720, width: 1280 });
    await page.getByRole("button", { name: "Change password" }).click();
    const failedUpdate = page.getByRole("dialog", { name: "Current password is incorrect." });
    await expect(failedUpdate).toBeVisible();
    await failedUpdate.getByRole("button", { name: "OK" }).click();
    await page.getByRole("button", { name: "Change password" }).click();
    const successfulUpdate = page.getByRole("dialog", { name: "Password changed successfully." });
    await expect(successfulUpdate).toBeVisible();
    await successfulUpdate.getByRole("button", { name: "OK" }).click();
    expect(passwordChangeRequests).toBe(2);
    await page.getByRole("button", { name: "Open account menu" }).click();
    await page.getByRole("menuitem", { name: "Preferences" }).click();
    await expect(page).toHaveURL(/\/preferences$/u);
    await expect(page.getByText("Appearance")).toBeVisible();

    await page.setViewportSize({ height: 844, width: 390 });
    await expect(page.getByRole("button", { name: "Go to Home" })).toBeVisible();
    await page.getByRole("button", { name: "Go to Home" }).click();
    await expect(page).toHaveURL(/\/UTCLSDM\/?$/u);
    await expect(page.locator(".home-dashboard__hero-title")).toContainText(/Good morning\s+Test User/iu);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await page.setViewportSize({ height: 720, width: 1280 });
    await page.getByRole("button", { name: "Open account menu" }).click();
    await page.getByRole("menuitem", { name: "Logout" }).click();
    await expect(page).toHaveURL(/\/login$/u);
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
    await expect(page.getByText("Loading sign in")).toHaveCount(0);
    expect(browserErrors).toEqual([]);
});

test("signing out keeps a visible spinner until the Login form has loaded", async ({ page }) =>
{
    const loginCode = Promise.withResolvers<void>();
    await page.addInitScript(() => localStorage.setItem("utclsdm.authentication.token", "existing-token"));
    await page.route("**/TESTAPI/api/Login/Session/Initialize", route => route.fulfill({ json: initializedSession }));
    await page.route("**/TESTAPI/api/Login/Branch/Menu", route => route.fulfill({ json: menuResponse }));
    await page.route("**/TESTAPI/api/Login/Page/Settings", route => route.fulfill({ json: publicPage }));
    await page.route("**/TESTAPI/api/Login/Brand/Settings", route => route.fulfill({ json: publicBrand }));
    await page.route("**/TESTAPI/api/Home/Initialize", route => route.fulfill({ json: homeInitialize }));
    await page.route("**/TESTAPI/api/Home/Activity", route => route.fulfill({ json: homeActivity }));
    await page.route("**/assets/LoginPage-*.js", async (route) =>
    {
        await loginCode.promise;
        await route.continue();
    });

    try
    {
        await page.goto("/UTCLSDM/");
        await page.getByRole("button", { name: "Open account menu" }).click();
        const script = page.waitForRequest("**/assets/LoginPage-*.js");
        await page.getByRole("menuitem", { name: "Logout", exact: true }).click();
        await script;
        await expect(page.locator('[data-platform-loading="fullscreen"] [aria-busy="true"]')).toBeVisible();
        await expect(page.getByRole("navigation", { name: "Application navigation" })).toBeHidden();

        loginCode.resolve();
        await expect(page.getByRole("form", { name: "Sign in" })).toBeVisible();
        await expect(page).toHaveURL(/\/login$/u);
    }
    finally { loginCode.resolve(); }
});

test("Home stays usable while recent activity is slow or unavailable", async ({ page }) =>
{
    await page.addInitScript(() => localStorage.setItem("utclsdm.authentication.token", "existing-token"));
    await page.route("**/TESTAPI/api/Login/Session/Initialize", async (route) => route.fulfill({ json: initializedSession }));
    await page.route("**/TESTAPI/api/Login/Branch/Menu", async (route) => route.fulfill({ json: menuResponse }));
    await page.route("**/TESTAPI/api/Login/Brand/Settings", async (route) => route.fulfill({ json: publicBrand }));
    await page.route("**/TESTAPI/api/Home/Initialize", async (route) => route.fulfill({ json: homeInitialize }));
    await page.route("**/TESTAPI/api/Home/Activity", async (route) =>
    {
        await new Promise<void>((resolve) => setTimeout(resolve, 2_000));
        await route.fulfill({ status: 502, json: { message: "Unavailable" } });
    });

    await page.goto("/UTCLSDM/");
    await expect(page.locator(".home-dashboard__hero-title")).toContainText(/Good morning\s+Test User/iu);
    await expect(page.getByText("Loading recent menus...")).toBeVisible();
    await expect(page.getByText("Loading login activity...")).toBeVisible();
    const spinner = page.locator('[data-platform-loading="fullscreen"] [aria-busy="true"]');
    await expect(spinner).toHaveCSS("pointer-events", "none");
    await page.getByRole("button", { name: "Go to Home" }).click({ trial: true });
    await expect(page.getByText("Recent menus are temporarily unavailable.")).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("Login activity is temporarily unavailable.")).toBeVisible();
});

test("Home shows session identity when Home initialization is unavailable", async ({ page }) =>
{
    await page.addInitScript(() => localStorage.setItem("utclsdm.authentication.token", "existing-token"));
    await page.route("**/TESTAPI/api/Login/Session/Initialize", async (route) => route.fulfill({ json: initializedSession }));
    await page.route("**/TESTAPI/api/Login/Branch/Menu", async (route) => route.fulfill({ json: menuResponse }));
    await page.route("**/TESTAPI/api/Login/Brand/Settings", async (route) => route.fulfill({ json: publicBrand }));
    await page.route("**/TESTAPI/api/Home/Initialize", async (route) => route.fulfill({ status: 502, json: { message: "Unavailable" } }));
    await page.route("**/TESTAPI/api/Home/Activity", async (route) => route.fulfill({ json: homeActivity }));

    await page.goto("/UTCLSDM/");
    await expect(page.locator(".home-dashboard__hero-title")).toContainText(/Good Morning\s+Test User/iu);
    await expect(page.getByText(/Some Home information is temporarily unavailable/u)).toBeVisible();
    await expect(page.getByRole("button", { name: "Go to Home" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Recent Open Menus" })).toBeVisible();
});

test("header lists branches beside Home and the account menu toggles full screen", async ({ page }) =>
{
    await page.addInitScript(() => localStorage.setItem("utclsdm.authentication.token", "existing-token"));
    await page.route("**/TESTAPI/api/Login/Session/Initialize", async (route) => route.fulfill({ json: initializedSession }));
    await page.route("**/TESTAPI/api/Login/Branch/Menu", async (route) => route.fulfill({ json: menuResponse }));
    await page.route("**/TESTAPI/api/Login/Brand/Settings", async (route) => route.fulfill({ json: publicBrand }));
    await page.route("**/TESTAPI/api/Home/Initialize", async (route) => route.fulfill({ json: homeInitialize }));
    await page.route("**/TESTAPI/api/Home/Activity", async (route) => route.fulfill({ json: homeActivity }));
    await page.goto("/UTCLSDM/");

    const trigger = page.getByRole("button", { name: "Open account menu" });
    const menu = page.getByRole("menu", { name: "Account" });
    const branch = page.getByRole("button", { name: "Change current branch" });
    await expect(branch).toHaveText("Main Branch");
    const branchBox = (await branch.boundingBox())!;
    expect(branchBox.x + branchBox.width).toBeLessThanOrEqual((await page.getByRole("button", { name: "Go to Home" }).boundingBox())!.x);
    await branch.click();
    await expect(page.getByRole("menu", { name: "Available branches" }).getByRole("menuitem")).toHaveText([ /Main Branch/u, /Second Branch/u ]);
    if (process.env.HEADER_PREVIEW === "1") await page.screenshot({ path: "test-results/header-desktop.png" });
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 375, height: 667 });
    await branch.click();
    const branches = page.getByRole("menu", { name: "Available branches" });
    await expect.poll(async () => { const box = (await branches.boundingBox())!; return box.x >= 0 && box.x + box.width <= 375; }).toBe(true);
    if (process.env.HEADER_PREVIEW === "1") await page.screenshot({ path: "test-results/header-mobile.png" });
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 1280, height: 720 });
    await trigger.click();
    await menu.getByRole("menuitem", { name: "Full screen", exact: true }).click();
    await expect.poll(() => page.evaluate(() => document.fullscreenElement !== null)).toBe(true);
    await expect(menu).toHaveCount(0);
    await trigger.click();
    await menu.getByRole("menuitem", { name: "Exit full screen" }).click();
    await expect.poll(() => page.evaluate(() => document.fullscreenElement !== null)).toBe(false);
});
