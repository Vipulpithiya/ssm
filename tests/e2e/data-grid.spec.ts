import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const userDetails = {
    Login_ID: 2, Login_Display_Name: "User Test", Login_User_Name: "tester", Login_Email: "tester@example.invalid",
    Login_Mobile_No: "1234567890", Login_Branch_Code: 1, Login_Is_Active: true, Login_Branch_Is_Admin: false,
};

const gridMenus = { tables: {
    Login_Branch_Menus: [
        { Menu_Code: "71", Menu_Name: "Administration", Menu_Is_Last_Level: false, Menu_Parent_Code: null, Menu_Sort_Order: "1" },
        { Menu_Code: "710301", Menu_Name: "Roles", Menu_Is_Last_Level: true, Menu_Parent_Code: "71", Menu_Sort_Order: "1" },
        { Menu_Code: "710303", Menu_Name: "Users", Menu_Icon: "UserIcon", Menu_Is_Last_Level: true, Menu_Parent_Code: "71", Menu_Sort_Order: "2" },
        { Menu_Code: "710325", Menu_Name: "Password Reset", Menu_Is_Last_Level: true, Menu_Parent_Code: "71", Menu_Sort_Order: "3" },
        { Menu_Code: "010901", Menu_Name: "General Ledger", Menu_Is_Last_Level: true, Menu_Parent_Code: null, Menu_Sort_Order: "5" },
        { Menu_Code: "801001", Menu_Name: "Manager's New Grid", Menu_Is_Last_Level: true, Menu_Parent_Code: null, Menu_Sort_Order: "4" },
    ],
    Login_Branch_Menus_Actions: [
        ...[ [ "01", "New", "Administration/Security/Roles?QString1=0" ], [ "02", "Edit", "DataGrid?QString=710301-02" ],
            [ "03", "Delete", "DataGrid?QString=710301-03" ], [ "04", "View", "DataGrid?QString=710301-04" ] ]
            .map(([ Action_Code, Action_Name, Menu_Action_Route ]) => ({ Menu_Code: "710301", Action_Code, Action_Name, Menu_Action_Route })),
        ...[ [ "01", "New", "Administration/Security/Users?QString1=0" ], [ "02", "Edit", "DataGrid?QString=710303-02" ],
            [ "03", "Delete", "DataGrid?QString=710303-03" ], [ "04", "View", "DataGrid?QString=710303-04" ] ]
            .map(([ Action_Code, Action_Name, Menu_Action_Route ]) => ({ Menu_Code: "710303", Action_Code, Action_Name, Menu_Action_Route })),
        { Menu_Code: "710325", Action_Code: "01", Action_Name: "List", Menu_Action_Route: "DataGrid?QString=710325-01" },
        { Menu_Code: "010901", Action_Code: "04", Action_Name: "View", Menu_Action_Route: "DataGrid?QString=010901-04" },
        { Menu_Code: "801001", Action_Code: "01", Action_Name: "List", Menu_Action_Route: "DataGrid?QString=801001-01" },
    ],
}, outputParameters: {} };

const grids: Record<string, { readonly heading: string; readonly frozen: number; readonly rows: readonly Record<string, unknown>[] }> = {
    "010901-04": { heading: "General Ledger", frozen: 0, rows: [ { LA_Name: "Cash Ledger", CA_Active: true } ] },
    "710301-02": { heading: "Roles", frozen: 2, rows: [
        { ED_Edit: 1, "LA_Role Name": "Admin (STAR)", LA_Description: "Branch administrator role for STAR", CA_Active: true, "DT_Created on": "2026-10-18T01:52:03Z" },
        { ED_Edit: 2, "LA_Role Name": "Accountant (STAR)", LA_Description: "Accountant role for STAR", CA_Active: false, "DT_Created on": "2026-10-18T01:52:03Z" },
        { ED_Edit: 3, "LA_Role Name": "User (STAR)", LA_Description: "General user role for STAR", CA_Active: true, "DT_Created on": "2026-10-18T01:52:03Z" },
    ] },
    "710301-03": { heading: "Roles", frozen: 2, rows: [
        { DL_Delete: 1, "LA_Role Name": "Admin (STAR)", LA_Description: "Branch administrator role for STAR", CA_Active: true },
    ] },
    "710301-04": { heading: "Roles", frozen: 2, rows: [
        { "LA_Role Name": "Admin (STAR)", LA_Description: "Branch administrator role for STAR", CA_Active: true },
        { "LA_Role Name": "Accountant (STAR)", LA_Description: "Accountant role for STAR", CA_Active: false },
    ] },
    "710303-02": { heading: "Users", frozen: 3, rows: [
        { ED_Edit: 2, IV_Pic: null, LA_Name: "User Test", "LA_User Id": "tester", CA_Active: true },
    ] },
    "710303-03": { heading: "Users", frozen: 0, rows: [ { DL_Delete: 2, LA_Name: "User Test" } ] },
    "710303-04": { heading: "Users", frozen: 0, rows: [ { LA_Name: "User Test" } ] },
    "710325-01": { heading: "Password Reset", frozen: 3, rows: [
        { RP_Edit: 2, LA_Name: "User Test", "LA_User Id": "tester", CA_Active: true },
    ] },
    "801001-01": { heading: "New configuration", frozen: 0, rows: Array.from({ length: 36 }, (_, index) => ({
        LA_Name: index === 0 ? "Added by manager" : `Record ${String(index + 1).padStart(2, "0")}`,
        N2_Amount: index + 12.5,
        "LA_Description": index === 0 ? "A longer column value to demonstrate column auto-fit" : "Example data",
    })) },
};

const editorRoutes: Readonly<Record<string, string>> = {
    "710301-02": "Administration/Security/Roles?QString1=Key",
    "710303-02": "Administration/Security/Users?QString1=Key",
};

async function prepare(page: Page, requests: string[], roleRows?: readonly Record<string, unknown>[]): Promise<void>
{
    const configuredGrids = roleRows === undefined ? grids : { ...grids, "710301-02": { ...grids["710301-02"]!, rows: roleRows } };
    await page.addInitScript(() => {
        localStorage.setItem("utclsdm.authentication.token", "grid-test-token");
        sessionStorage.removeItem("utclsdm.authentication.first-login-password");
    });
    await page.route("**/TESTAPI/api/Login/Session/Initialize", async (route) => route.fulfill({ json: { tables: {
        Login_Session_Details: [ { Login_Display_Name: "Grid Tester", Login_Branch_Code: 1, Login_Password_Changed_At: "2026-10-01T00:00:00Z" } ],
        Login_Branch_List: [ { Branch_Code: 1, Branch_Name: "STAR", Tenant_Code: 1, Tenant_Name: "STAR" } ],
    } } }));
    await page.route("**/TESTAPI/api/Login/Branch/Menu", async (route) => route.fulfill({ json: gridMenus }));
    await page.route("**/TESTAPI/api/Home/Initialize", async (route) => route.fulfill({ json: { tables: {}, outputParameters: {} } }));
    await page.route("**/TESTAPI/api/Login/Brand/Settings", async (route) => route.fulfill({ json: { tables: { Brand_Settings: [] } } }));
    await page.route("**/TESTAPI/api/Dropdown/Security/Role/Active?*", (route) => route.fulfill({ json: { tables: {
        Role_Master_Dropdown: [ { Col1: 3, Col2: "User (STAR)", Col3: "General role" } ],
    } } }));
    await page.route("**/TESTAPI/api/Administration/Security/Roles/MenuActionMatrix?*", (route) => route.fulfill({ json: { tables: {
        Roles_Menu_Action_Matrix: [ { Menu_Code: "710303", Menu_Name: "Users", Menu_Is_Last_Level: true,
            Menu_Action_Code1: "04", Menu_Action_Name1: "View", Menu_Action_Allowed1: true } ],
    } } }));
    await page.route("**/TESTAPI/api/System/DataGrid/Initialize", async (route) => {
        expect(route.request().method()).toBe("POST");
        expect(route.request().headers()["authorization"]).toBe("Bearer grid-test-token");
        const request = route.request().postDataJSON() as Record<string, unknown>;
        const action = String(request.ActionQString ?? "");
        const code = action;
        requests.push("INIT:" + code + ":" + String(request.ActionQString));
        expect(request).toEqual({
            ActionQString: request.ActionQString,
            DropDown_Value: -1,
            Button_Click: -1,
        });
        const grid = configuredGrids[code];
        if (!grid) {
            await route.fulfill({ status: 404, json: { error: "Grid SQL is not configured" } });
            return;
        }
        const columns = Object.keys(grid.rows[0] ?? {}).map((Field, index) => ({
            Ordinal: index + 1, Field, SqlType: "varchar(60)",
        }));
        await route.fulfill({ json: { tables: { DataGrid_Initialize: [ {
            DataGrid_QString: code,
            DataGrid_Settings_JSON: JSON.stringify({ DataGrid_QString: code, DataGrid_Page_Heading: grid.heading,
                DataGrid_Edit_Route: editorRoutes[code] ?? null }),
            DataGrid_DropDowns_JSON: JSON.stringify([ { DataGrid_DropDown_Value: 0, DataGrid_DropDown_Text: "All" } ]),
            DataGrid_Selected_DropDown_Value: 0,
            DataGrid_Selected_Button_Click: 0,
            DataGrid_Frozen_Cols: grid.frozen,
            DataGrid_Columns_JSON: JSON.stringify(columns),
        } ] } } });
    });
    await page.route("**/TESTAPI/api/System/DataGrid/Execute", async (route) => {
        expect(route.request().headers()["authorization"]).toBe("Bearer grid-test-token");
        const request = route.request().postDataJSON() as Record<string, unknown>;
        expect(request.DropDown_Value).toBe(0);
        expect(request.Button_Click).toBe(0);
        const action = String(request.ActionQString ?? "");
        const code = action;
        requests.push("EXECUTE:" + code + ":" + action);
        const grid = configuredGrids[code];
        if (!grid) {
            await route.fulfill({ status: 404, json: { error: "Grid SQL is not configured" } });
            return;
        }
        await route.fulfill({ json: { tables: { DataGrid_Execute: [ {
            DataGrid_QString: code,
            DataGrid_Rows_JSON: JSON.stringify(grid.rows),
            DataGrid_Row_Count: grid.rows.length,
        } ] } } });
    });
    await page.route("**/TESTAPI/api/Administration/Security/Users/Details?*", async (route) => {
        const key = new URL(route.request().url()).searchParams.get("QString1");
        if (key === "2")
        {
            expect(route.request().headers()["authorization"]).toBe("Bearer grid-test-token");
            return route.fulfill({ json: { tables: {
                User_Master_Details: [ userDetails ],
                User_Branch_Role_Mapping: [ { Role_Code: 3 } ],
            } } });
        }
        requests.push("ROLE_LIST:" + key);
        await route.fulfill({ json: {
            tables: { Role_Master: [
                { Role_Code: 1, Role_Name: "Admin (STAR)", Role_Description: "Branch administrator role for STAR" },
                { Role_Code: 2, Role_Name: "Accountant (STAR)", Role_Description: "Accountant role for STAR" },
                { Role_Code: 3, Role_Name: "User (STAR)", Role_Description: "General user role for STAR" },
            ] },
        } });
    });
    await page.route("**/TESTAPI/api/Administration/Security/Role/Details?*", async (route) => {
        const code = Number(new URL(route.request().url()).searchParams.get("QString1"));
        requests.push("ROLE_DETAILS:" + code);
        await route.fulfill({ json: {
            tables: { Role_Details: [ { Role_Code: code, Role_Name: "Admin (STAR)", Role_Description: "Branch admin", Role_Is_Active: true, Role_Branch_Code: 1 } ], Role_Menu_Action_Mapping: [] },
        } });
    });
}

for (const [ menu, menuCode ] of [ [ "Roles", "710301" ], [ "Users", "710303" ] ] as const)
{
    test(`${menu} Edit, Delete and View keep one fullscreen loader until the grid settles`, async ({ page }) =>
    {
        await prepare(page, []);
        let gridLoad: { code: string; initialize: Promise<void>; execute: Promise<void>; fail: boolean } | undefined;
        await page.route(/\/api\/System\/DataGrid\/(Initialize|Execute)$/u, async (route) =>
        {
            const loading = gridLoad;
            if (loading && (route.request().postDataJSON() as { ActionQString: string }).ActionQString === loading.code)
            {
                if (route.request().url().endsWith("/Initialize")) await loading.initialize;
                else
                {
                    await loading.execute;
                    if (loading.fail) return route.fulfill({ status: 502, json: { message: "Database query failed" } });
                }
            }
            return route.fallback();
        });

        await page.goto(`/UTCLSDM/Administration/Security/${menu}?QString1=0`);
        const toolbar = page.getByRole("toolbar", { name: "Screen actions" });
        const spinner = page.locator('[data-platform-loading="fullscreen"] [aria-busy="true"]');
        await expect(toolbar).toBeVisible();
        await expect(spinner).toHaveCount(0);

        for (const [ action, suffix ] of [ [ "Edit", "02" ], [ "Delete", "03" ], [ "View", "04" ] ] as const)
        {
            const initialize = Promise.withResolvers<void>();
            const execute = Promise.withResolvers<void>();
            const code = `${menuCode}-${suffix}`;
            const fail = menu === "Users" && action === "View";
            gridLoad = { code, initialize: initialize.promise, execute: execute.promise, fail };

            try
            {
                await toolbar.getByRole("button", { name: action, exact: true }).click();
                await expect(spinner).toHaveCount(1);
                await expect(spinner).toContainText("Loading");
                await spinner.evaluate((element, value) => element.setAttribute("data-observed", value), code);

                const rows = page.waitForRequest("**/TESTAPI/api/System/DataGrid/Execute");
                initialize.resolve();
                await rows;
                await expect(spinner).toHaveCount(1);
                await expect(spinner).toHaveAttribute("data-observed", code);

                execute.resolve();
                if (fail) await expect(page.getByText(/Unable to load Data Grid/u)).toBeVisible();
                else
                {
                    await expect(page.getByRole("toolbar", { name: `${menu} actions` })).toBeVisible();
                    await expect(page.locator(".screen-page--card footer")).toHaveCount(0);
                }
                await expect(spinner).toHaveCount(0);
                await expect(page.getByText("Database query failed")).toHaveCount(0);
            }
            finally
            {
                initialize.resolve();
                execute.resolve();
            }
        }
    });
}

test("View-only Users cannot load the create or edit form", async ({ page }) =>
{
    await prepare(page, []);
    await page.route("**/TESTAPI/api/Login/Branch/Menu", (route) => route.fulfill({ json: { tables: {
        ...gridMenus.tables,
        Login_Branch_Menus_Actions: gridMenus.tables.Login_Branch_Menus_Actions.filter((action) =>
            action.Menu_Code === "710303" && action.Action_Code === "04"),
    } } }));
    const formRequests: string[] = [];
    page.on("request", (request) =>
    {
        const path = new URL(request.url()).pathname;
        if (/\/(Users\/(Details|Save)|Role\/Active|Roles\/MenuActionMatrix)$/u.test(path)) formRequests.push(path);
    });
    for (const key of [ 0, 2 ])
    {
        await page.goto(`/UTCLSDM/menu/710303?QString1=${key}`);
        await expect(page.getByText("You do not have permission to open this User action.")).toBeVisible();
        await expect(page.getByRole("button", { name: /^(Save|Update)$/u })).toHaveCount(0);
    }
    expect(formRequests).toEqual([]);
});

test("Users shares the card footer and saves validated details, and role assignments, and keeps the stored photo", async ({ page }) =>
{
    await prepare(page, []);
    const calls: string[] = [];
    const writes: Record<string, unknown>[] = [];
    const storedPhotoId = "767ca0fc-f55e-42f2-95a8-3efd3ce5e1a1";
    let persistedName = userDetails.Login_Display_Name;
    await page.route("**/TESTAPI/api/Administration/Security/Users/Details?*", async (route) => {
        if (new URL(route.request().url()).searchParams.get("QString1") !== "2") return route.fallback();
        return route.fulfill({ json: { tables: {
            User_Master_Details: [ { ...userDetails, Login_Display_Name: persistedName, Login_Profile_Pic: storedPhotoId } ],
            User_Branch_Role_Mapping: [ { Role_Code: 3 } ],
        } } });
    });
    await page.route("**/TESTAPI/api/Administration/Security/Users/Save", async (route) => {
        expect(route.request().headers().authorization).toBe("Bearer grid-test-token");
        const payload = route.request().postDataJSON() as Record<string, unknown>;
        writes.push(payload);
        calls.push("save");
        if (writes.length === 1) return route.fulfill({ status: 500, json: { message: "SQL server exception in private procedure" } });
        if (payload.Login_ID === 2) persistedName = String(payload.Login_Display_Name);
        await route.fulfill({ json: { tables: { sp_Login_Master: [ { ReturnVal: 1, ReturnType: "success", ReturnMessage: "User saved." } ] } } });
    });

    await page.goto("/UTCLSDM/menu/710303");
    const card = page.locator(".screen-page--card");
    const footer = card.locator(".form-footer");
    const form = page.getByRole("form", { name: "User form" });
    const displayName = form.getByRole("textbox", { name: "Display Name", exact: true });
    const save = footer.getByRole("button", { name: "Save", exact: true });
    await expect(card.locator('.screen-heading__icon [data-icon-name="UserIcon"] svg')).toBeVisible();
    await expect(footer.getByRole("button")).toHaveText([ "Save", "Reset" ]);
    await expect(form.getByRole("group", { name: "Profile Picture" })).toHaveCount(0);
    await expect(footer.getByRole("status")).toHaveText("Unchanged");
    await save.click();
    await expect(form.getByText("Display Name is required.")).toBeVisible();
    await expect(displayName).toBeFocused();
    expect(writes).toHaveLength(0);

    await displayName.fill("Sample User");
    await form.getByRole("textbox", { name: "User Name", exact: true }).fill("sample.user");
    await form.getByRole("textbox", { name: "Email Address", exact: true }).fill("sample@example.invalid");
    await form.getByRole("textbox", { name: "Mobile Number", exact: true }).fill("1234567890");
    await form.getByRole("checkbox", { name: "User (STAR)", exact: true }).check();
    await save.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Could not save the user.");
    await expect(dialog.getByText(/SQL server exception/u)).toHaveCount(0);
    await dialog.getByRole("button", { name: "OK" }).click();
    await expect(displayName).toHaveValue("Sample User");
    await save.click();
    await expect(dialog).toContainText("User saved.");
    expect(calls).toEqual([ "save", "save" ]);
    expect(writes[1]).toEqual({
        Login_ID: 0, Login_Display_Name: "Sample User", Login_User_Name: "sample.user", Login_Email: "sample@example.invalid",
        Login_Mobile_No: "1234567890", Login_Profile_Pic: "", Login_EMP_Code: "", Login_Is_Active: true,
        Login_Branch_Is_Admin: false, Login_Branch_Role_Mapping: [ { Role_Code: 3 } ],
    });
    await dialog.getByRole("button", { name: "OK" }).click();
    await expect(displayName).toHaveValue("");

    await card.getByRole("toolbar", { name: "Screen actions" }).getByRole("button", { name: "Edit", exact: true }).click();
    await card.getByRole("button", { name: "Edit 2", exact: true }).click();
    await expect(displayName).toHaveValue(userDetails.Login_Display_Name);
    await expect(footer.getByRole("status")).toHaveText("Unchanged");
    await displayName.fill("Temporary name");
    await expect(footer.getByRole("status")).toHaveText("Unsaved changes");
    await footer.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(displayName).toHaveValue(userDetails.Login_Display_Name);
    await expect(form.getByRole("checkbox", { name: "User (STAR)", exact: true })).toBeChecked();
    await displayName.fill("Updated User");
    await footer.getByRole("button", { name: "Update", exact: true }).click();
    await expect(dialog).toContainText("User saved.");
    expect(writes[2]).toMatchObject({ Login_ID: 2, Login_Display_Name: "Updated User", Login_Profile_Pic: storedPhotoId,
        Login_Branch_Role_Mapping: [ { Role_Code: 3 } ] });
    await dialog.getByRole("button", { name: "OK" }).click();
    await expect(displayName).toHaveValue("Updated User");
    await expect(footer.getByRole("status")).toHaveText("Saved");
    await displayName.fill("Another change");
    await expect(footer.getByRole("status")).toHaveText("Unsaved changes");
    await footer.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(displayName).toHaveValue("Updated User");
    await expect(footer.getByRole("status")).toHaveText("Saved");
});

test("Roles and Users use one aligned full-width screen toolbar on forms and DataGrids", async ({ page }) =>
{
    const requests: string[] = [];
    await prepare(page, requests);

    const frame = async (): Promise<{ left: number; width: number; bodyLeft: number; bodyTop: number; bottom: number; actionCount: number }> =>
        page.evaluate(() => {
            const shell = document.querySelector<HTMLElement>(".screen-page")!;
            const toolbar = shell.querySelector<HTMLElement>(".common-toolbar")!;
            const body = shell.querySelector<HTMLElement>(".screen-page__body")!;
            const barRect = toolbar.getBoundingClientRect();
            const bodyRect = body.getBoundingClientRect();
            return {
                left: barRect.left,
                width: barRect.width,
                bodyLeft: bodyRect.left,
                bodyTop: bodyRect.top,
                bottom: barRect.bottom,
                actionCount: toolbar.querySelectorAll(".common-toolbar__actions button").length,
            };
        });

    await page.goto("/UTCLSDM/Administration/Security/Roles?QString1=0");
    await expect(page.getByRole("region", { name: "Role action permissions" })).toBeVisible();
    const roleForm = await frame();
    expect(roleForm.actionCount).toBe(4);
    const counts = page.locator(".ant-input-show-count-suffix");
    await page.getByRole("heading", { name: "Create Role" }).click();
    await expect(counts).toHaveCount(2);
    await expect(counts.filter({ visible: true })).toHaveCount(0);
    await page.getByRole("textbox", { name: "Role name" }).focus();
    await expect(counts.filter({ visible: true })).toHaveText([ "0 / 25" ]);
    await page.getByRole("textbox", { name: "Role description" }).focus();
    await expect(counts.filter({ visible: true })).toHaveText([ "0 / 60" ]);
    const branchSwitcher = page.locator(".application-header__branch-trigger");
    await expect(branchSwitcher).toBeVisible();
    // Desktop shows icon and text; phones show only the icon.
    const actionLabels = page.locator(".common-toolbar__action .common-toolbar__label");
    await expect(page.locator(".common-toolbar__action svg")).toHaveCount(4);
    for (const label of await actionLabels.all()) expect((await label.boundingBox())!.width).toBeGreaterThan(20);
    if (process.env.DATAGRID_PREVIEW === "1") await page.screenshot({ path: "test-results/toolbar-desktop.png" });
    expect(roleForm.left).toBe(roleForm.bodyLeft);
    expect(roleForm.bodyTop).toBe(roleForm.bottom);

    await page.goto("/UTCLSDM/Administration/Security/Users?QString1=0");
    await expect(page.getByRole("toolbar", { name: "Screen actions" })).toBeVisible();
    const userForm = await frame();
    expect(userForm.actionCount).toBe(4);
    expect(userForm.left).toBeCloseTo(roleForm.left, 1);
    expect(userForm.width).toBeCloseTo(roleForm.width, 1);
    expect(userForm.bodyLeft).toBeCloseTo(roleForm.bodyLeft, 1);

    await page.goto("/UTCLSDM/DataGrid?QString=710301-02");
    await expect(page.getByRole("toolbar", { name: "Roles actions" })).toBeVisible();
    const roleGrid = await frame();
    await page.goto("/UTCLSDM/DataGrid?QString=710303-02");
    await expect(page.getByRole("toolbar", { name: "Users actions" })).toBeVisible();
    const userGrid = await frame();
    expect(roleGrid.left).toBeCloseTo(userGrid.left, 1);
    expect(roleGrid.width).toBeCloseTo(userGrid.width, 1);

    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(async () => (await frame()).width).toBeGreaterThan(300);
    // Wait for the mobile sidebar Push -> Over layout transition to settle.
    await expect.poll(async () => (await frame()).left).toBe(10);
    const mobileUsers = await frame();
    expect(mobileUsers.width).toBeGreaterThan(300);
    expect(mobileUsers.left).toBe(mobileUsers.bodyLeft);
    await page.goto("/UTCLSDM/Administration/Security/Roles?QString1=0");
    await expect(page.getByRole("region", { name: "Role action permissions" })).toBeVisible();
    await expect.poll(async () => (await frame()).left).toBe(mobileUsers.left);
    const mobileRoles = await frame();
    expect(mobileRoles.left).toBe(mobileUsers.left);
    expect(mobileRoles.width).toBe(mobileUsers.width);
    const toolbar = page.getByRole("toolbar", { name: "Screen actions" });
    await expect(toolbar.getByRole("heading", { name: "Create Role" })).toBeVisible();
    await expect(toolbar.locator(".common-toolbar__action svg")).toHaveCount(4);
    for (const label of await actionLabels.all()) await expect(label).toHaveCSS("width", "1px");
    const expectOneLine = async (): Promise<void> =>
    {
        const title = (await toolbar.getByRole("heading").boundingBox())!;
        let right = title.x + title.width;
        for (const button of await toolbar.getByRole("button").all())
        {
            const box = (await button.boundingBox())!;
            expect(box.x).toBeGreaterThanOrEqual(right);
            expect(box.y + box.height / 2).toBeCloseTo(title.y + title.height / 2, 0);
            right = box.x + box.width;
        }
        const bar = (await toolbar.boundingBox())!;
        expect(right).toBeLessThanOrEqual(bar.x + bar.width);
    };
    await expectOneLine();
    await expect(branchSwitcher).toBeVisible();
    const account = (await page.locator(".application-header__user-trigger").boundingBox())!;
    expect(account.x + account.width).toBeGreaterThan(370);
    if (process.env.DATAGRID_PREVIEW === "1") await page.screenshot({ path: "test-results/toolbar-mobile.png" });
    await toolbar.getByRole("button", { name: "Edit", exact: true }).click();
    await page.getByRole("button", { name: "Edit 1", exact: true }).click();
    await expect(toolbar.getByRole("button", { name: "Back", exact: true })).toBeVisible();
    await expect(page.locator('[data-platform-loading="fullscreen"] [aria-busy="true"]')).toHaveCount(0);
    await expectOneLine();
    if (process.env.DATAGRID_PREVIEW === "1") await page.screenshot({ path: "test-results/toolbar-mobile-edit.png" });
    await page.setViewportSize({ width: 320, height: 700 });
    await expectOneLine();
    if (process.env.DATAGRID_PREVIEW === "1") await page.screenshot({ path: "test-results/toolbar-mobile-320.png" });
    await toolbar.getByRole("heading").evaluate((title) => { title.textContent = "New Cash/Petty Cash Transfer Voucher"; });
    await expectOneLine();
    expect((await toolbar.boundingBox())!.height).toBeLessThan(64);
    if (process.env.DATAGRID_PREVIEW === "1") await page.screenshot({ path: "test-results/toolbar-mobile-long.png" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/UTCLSDM/Administration/Security/Roles?QString1=0");
    await expect(page.getByRole("region", { name: "Role action permissions" })).toBeVisible();
    const footer = page.locator(".form-footer");
    await footer.scrollIntoViewIfNeeded();
    const status = (await footer.getByRole("status").boundingBox())!;
    const reset = (await footer.getByRole("button", { name: "Reset" }).boundingBox())!;
    const save = (await footer.getByRole("button", { name: "Save", exact: true }).boundingBox())!;
    expect(save.x + save.width).toBeLessThan(reset.x);
    expect(reset.x + reset.width).toBeLessThan(status.x);
    expect(status.y + status.height / 2).toBeCloseTo(save.y + save.height / 2, 0);
});

test("Role Edit/Delete/View binds SQL-configured rows, retains audit/inactive data and opens authorized editor", async ({ page }) =>
{
    const requests: string[] = [];
    await prepare(page, requests);
    await page.goto("/UTCLSDM/Administration/Security/Roles?QString1=0");
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await expect(page).toHaveURL(/DataGrid\?QString=710301-02/u);
    await expect(page.getByText("Admin (STAR)").last()).toBeVisible();
    await expect(page.getByText("User (STAR)").last()).toBeVisible();
    expect(requests.filter((request) => request === "INIT:710301-02:710301-02")).toHaveLength(1);
    expect(requests.filter((request) => request === "EXECUTE:710301-02:710301-02")).toHaveLength(1);
    expect(requests).toContain("EXECUTE:710301-02:710301-02");
    const activeBadge = page.locator(".data-grid__boolean--yes").first();
    const inactiveBadge = page.locator(".data-grid__boolean--no");
    await expect(activeBadge).toHaveText("Yes");
    await expect(activeBadge).toHaveCSS("color", "rgb(21, 128, 61)");
    await expect(inactiveBadge).toHaveText("No");
    await expect(inactiveBadge).toHaveCSS("color", "rgb(180, 35, 24)");
    await expect(inactiveBadge).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(page.getByRole("columnheader", { name: /Created on/u })).toBeVisible();
    const editRole = page.getByRole("button", { name: "Edit 1", exact: true });
    await expect(editRole).toHaveClass(/\bant-btn-primary\b/u);
    await editRole.click();
    await expect(page).toHaveURL(/Administration\/Security\/Roles\?QString1=1/u);
    await expect(page.getByRole("region", { name: "Role action permissions" })).toBeVisible();
    expect(requests).toContain("ROLE_DETAILS:1");
    await expect(page.getByRole("region", { name: "Record information" })).toHaveCount(0);
    await expect(page.getByText(/Created (?:by|on)|Modified (?:by|on)/u)).toHaveCount(0);
    if (process.env.DATAGRID_PREVIEW === "1") await page.screenshot({ path: "test-results/record-form-preview.png" });
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await expect(page).toHaveURL(/DataGrid\?QString=710301-02/u);
    await editRole.click();
    await expect(page.getByRole("region", { name: "Role action permissions" })).toBeVisible();
    expect(requests.filter((request) => request === "INIT:710301-02:710301-02")).toHaveLength(1);

    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page).toHaveURL(/DataGrid\?QString=710301-03/u);
    const deleteRole = page.getByRole("button", { name: "Delete 1", exact: true });
    await expect(deleteRole).toHaveClass(/\bant-btn-default\b/u);
    await expect(deleteRole).toHaveClass(/\bant-btn-dangerous\b/u);
    expect(requests).toContain("EXECUTE:710301-03:710301-03");
    await deleteRole.click();
    await expect(page.getByText(/No record was changed/u)).toBeVisible();

    await page.getByRole("button", { name: "View", exact: true }).click();
    await expect(page).toHaveURL(/DataGrid\?QString=710301-04/u);
    await expect(page.getByText("Accountant (STAR)").last()).toBeVisible();
    expect(requests).toContain("EXECUTE:710301-04:710301-04");
});

test("User, Password Reset and manager-configured menus use both generic endpoints", async ({ page }) =>
{
    const requests: string[] = [];
    await prepare(page, requests);
    const roleNames = [ "User (STAR)", "Accountant", "Inventory User", "Manager", "Operations Manager" ];
    await page.route("**/TESTAPI/api/Dropdown/Security/Role/Active?*", (route) => route.fulfill({ json: { tables: {
        Role_Master_Dropdown: roleNames.map((name, index) => ({ Col1: index + 3, Col2: name, Col3: `${name} access` })),
    } } }));
    await page.goto("/UTCLSDM/menu/710303");
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await expect(page.getByText("User Test").last()).toBeVisible();
    expect(requests).toContain("INIT:710303-02:710303-02");
    expect(requests).toContain("EXECUTE:710303-02:710303-02");
    await page.getByRole("button", { name: "Edit 2", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Edit User" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Display Name", exact: true })).toHaveValue("User Test");
    const mobileNumber = page.getByRole("textbox", { name: "Mobile Number", exact: true });
    await mobileNumber.focus();
    await expect(mobileNumber).toBeFocused();
    await expect(mobileNumber).toHaveJSProperty("required", true);
    const userDetailsSection = page.getByRole("region", { name: "User details", exact: true });
    await expect(userDetailsSection.locator(".ant-form-item-required")).toHaveCount(4);
    await expect(userDetailsSection.locator(".ant-form-item-extra")).toHaveCount(0);
    const roleAssignment = page.getByRole("region", { name: "Branch role assignment" });
    const menuPreview = page.getByRole("region", { name: "Menu access preview" });
    await expect(roleAssignment.getByRole("checkbox", { name: "User (STAR)", exact: true })).toBeChecked();
    await expect(menuPreview.getByRole("tree", { name: "Menu access" })).toContainText("View");
    await page.setViewportSize({ width: 1440, height: 900 });
    const detailsBox = (await userDetailsSection.boundingBox())!;
    const roleBox = (await roleAssignment.boundingBox())!;
    const menuBox = (await menuPreview.boundingBox())!;
    expect(roleBox.y).toBeGreaterThanOrEqual(detailsBox.y + detailsBox.height);
    expect(menuBox.y).toBeCloseTo(roleBox.y);
    expect(menuBox.x).toBeGreaterThan(roleBox.x + roleBox.width);
    // The page box fills the workspace down to the footer, with Update and Reset visible.
    const workspaceBox = (await page.locator(".application-shell__content").boundingBox())!;
    const pageBox = (await page.locator(".screen-page--user-form").boundingBox())!;
    expect(workspaceBox.y + workspaceBox.height - pageBox.y - pageBox.height).toBeLessThanOrEqual(24);
    await expect(page.locator(".screen-page--user-form .form-footer")).toBeInViewport({ ratio: 1 });
    if (process.env.DATAGRID_PREVIEW === "1") await page.screenshot({ path: "test-results/user-form-preview.png" });
    const roleCards = roleAssignment.locator(".user-master__role");
    await expect(roleCards).toHaveCount(roleNames.length);
    const heights = await roleCards.evaluateAll((cards) => cards.map((card) => card.getBoundingClientRect().height));
    expect(new Set(heights).size).toBe(1);
    const operations = roleCards.filter({ hasText: "Operations Manager" });
    const checkbox = (await operations.getByRole("checkbox").boundingBox())!;
    const info = (await operations.getByRole("button", { name: "About Operations Manager" }).boundingBox())!;
    expect(info.y + info.height / 2).toBeCloseTo(checkbox.y + checkbox.height / 2, 0);

    await page.goto("/UTCLSDM/menu/710325");
    await expect(page.getByText("User Test").last()).toBeVisible();
    await expect(page.locator(".screen-page--card").getByRole("grid", { name: "Password Reset" })).toBeVisible();
    await expect(page.locator(".screen-page--card .form-footer")).toHaveCount(0);
    expect(requests).toContain("EXECUTE:710325-01:710325-01");
    await expect(page.locator(".data-grid__boolean--yes")).toHaveText("Yes");
    await expect(page.getByRole("button", { name: "Reset Password 2" })).toBeVisible();
    await page.getByRole("button", { name: "Reset Password 2" }).click();
    await expect(page.getByText(/No password was changed/u)).toBeVisible();

    await page.goto("/UTCLSDM/menu/801001");
    await expect(page.getByText("Added by manager").last()).toBeVisible();
    expect(requests).toContain("EXECUTE:801001-01:801001-01");
    expect(requests).toContain("INIT:801001-01:801001-01");
});

test("an ungranted data grid route cannot fetch backend data", async ({ page }) =>
{
    const requests: string[] = [];
    await prepare(page, requests);
    await page.goto("/UTCLSDM/DataGrid?QString=999999-02");
    await expect(page.getByRole("region", { name: "Page not found" })).toBeVisible();
    expect(requests).toEqual([]);
});

test("General Ledger uses its exact SQL-configured Grid ID without adding 10 to the action", async ({ page }) =>
{
    const requests: string[] = [];
    await prepare(page, requests);
    await page.goto("/UTCLSDM/DataGrid?QString=010901-04");
    await expect(page.getByText("Cash Ledger")).toBeVisible();
    expect(requests).toContain("INIT:010901-04:010901-04");
    expect(requests).toContain("EXECUTE:010901-04:010901-04");
});

test("Grid server failures show a safe message without SQL details", async ({ page }) =>
{
    const requests: string[] = [];
    await prepare(page, requests);
    await page.route("**/TESTAPI/api/System/DataGrid/Initialize", (route) => route.fulfill({
        status: 500, json: { error: "SQL Server internal table and connection details" },
    }));
    await page.goto("/UTCLSDM/DataGrid?QString=010901-04");
    await expect(page.getByText(/Unable to load Data Grid from UTCLSDMAPI/u)).toBeVisible();
    await expect(page.getByText("SQL Server internal table and connection details")).toHaveCount(0);
    expect(requests.some((request) => request.startsWith("EXECUTE:"))).toBe(false);
});

test("Roles Edit uses the Platform toolbar, search, settings and filtered CSV export", async ({ page }) =>
{
    const requests: string[] = [];
    await prepare(page, requests);
    await page.goto("/UTCLSDM/DataGrid?QString=710301-02");
    const tools = page.getByRole("toolbar", { name: "Roles actions" });
    const grid = page.getByRole("grid", { name: "Roles" });
    await expect(grid).toBeVisible();
    const edit = page.getByRole("button", { name: "Edit 1" });
    await expect(edit.locator("svg")).toBeVisible();
    await expect(edit).toHaveText("");
    await expect(tools.getByRole("button", { name: "Refresh" })).toBeVisible();
    await expect(tools.getByRole("button", { name: "Auto-fit columns" })).toBeVisible();
    const search = page.getByRole("textbox", { name: "Search records" });
    await search.fill("Accountant");
    await expect(page.getByText("Accountant (STAR)").last()).toBeVisible();
    await expect(page.getByText("Admin (STAR)").last()).not.toBeVisible();
    const exportFinished = page.waitForEvent("download");
    await tools.getByRole("button", { name: "Export CSV" }).click();
    const download = await exportFinished;
    expect(download.suggestedFilename()).toBe("DataGrid.csv");
    const csv = readFileSync((await download.path())!, "utf8");
    expect(csv).toContain("Accountant (STAR)");
    expect(csv).not.toContain("Admin (STAR)");
    expect(csv).not.toContain('"Edit"');
    await search.clear();
    await expect(page.getByText("Admin (STAR)").last()).toBeVisible();
    await tools.getByRole("button", { name: "Auto-fit columns" }).click();
    await tools.getByRole("button", { name: "Grid settings" }).click();
    const settings = page.getByRole("dialog", { name: "Grid settings" });
    await expect(settings.getByText("Column search", { exact: true })).toBeVisible();
    await expect(settings.getByRole("textbox", { name: "Find columns" })).toBeVisible();
    await settings.getByRole("checkbox", { name: "Description", exact: true }).uncheck();
    await settings.getByRole("button", { name: "Close" }).click();
    await expect(settings).toBeHidden();
    await expect(grid.getByRole("columnheader", { name: /Description/u })).toHaveCount(0);
    await expect(page.getByRole("combobox", { name: "Page Size" })).toBeVisible();
    if (process.env.DATAGRID_PREVIEW === "1") await page.screenshot({ path: "test-results/grid-redesign-preview.png", fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole("button", { name: "Edit 1", exact: true })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Pages" })).toBeVisible();
});

test("configured date columns use the same 24-hour timestamp in the grid, search and CSV", async ({ page }) =>
{
    await prepare(page, [], [
        { ED_Edit: 1, LA_Name: "Timed record", DD_Recorded: "2026-12-03T21:07:09.1234567+05:30" },
        { ED_Edit: 2, LA_Name: "Date-only record", DD_Recorded: "2026-12-03" },
    ]);
    await page.goto("/UTCLSDM/DataGrid?QString=710301-02");
    const grid = page.getByRole("grid", { name: "Roles" });
    const timestamp = "03-Dec-2026 21:07:09";
    await expect(grid.getByText(timestamp, { exact: true })).toBeVisible();
    await expect(grid.getByText("03-Dec-2026 00:00:00", { exact: true })).toBeVisible();

    await page.getByRole("textbox", { name: "Search records" }).fill(timestamp);
    await expect(grid.getByText("Timed record", { exact: true })).toBeVisible();
    await expect(grid.getByText("Date-only record", { exact: true })).toHaveCount(0);
    const downloaded = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export CSV" }).click();
    const csv = readFileSync((await (await downloaded).path())!, "utf8");
    expect(csv).toContain(`"Timed record","${timestamp}"`);
});

test("Roles Edit selects matching records across pages and opens the exact SQL record key", async ({ page }) =>
{
    const requests: string[] = [];
    const roles = Array.from({ length: 24 }, (_, index) => ({
        ED_Edit: index + 1, LA_Role_Name: `${index < 12 ? "Regional" : "Local"} role ${index + 1}`,
        CA_Active: true, HC_Internal: "Hidden value",
    }));
    await prepare(page, requests, roles);
    await page.goto("/UTCLSDM/DataGrid?QString=710301-02");
    const grid = page.getByRole("grid", { name: "Roles" });
    const pages = page.getByRole("navigation", { name: "Pages" });
    await expect(grid.getByText("Regional role 1", { exact: true })).toBeVisible();
    await expect(grid.getByText("Hidden value", { exact: true })).toHaveCount(0);
    const search = page.getByRole("textbox", { name: "Search records" });
    await search.fill("Regional");
    await expect(page.getByText(/12 of 24 records/u)).toBeVisible();
    await grid.getByRole("checkbox", { name: "Select all matching records" }).check();
    await expect(page.getByText(/12 rows selected/u)).toBeVisible();
    await pages.getByRole("button", { name: "Next Page" }).click();
    await expect(grid.getByText("Regional role 11", { exact: true })).toBeVisible();
    await expect(grid.getByRole("checkbox", { name: "Select record 11", exact: true })).toBeChecked();
    await pages.getByRole("combobox", { name: "Page Size" }).click();
    await page.getByRole("option", { name: "25 / page" }).click();
    await expect(pages.getByRole("button", { name: "Next Page" })).toBeDisabled();
    await expect(page.getByText(/12 rows selected/u)).toBeVisible();
    expect(requests.filter((request) => request.startsWith("EXECUTE:710301-02"))).toHaveLength(1);
    await grid.getByRole("button", { name: "Edit 1", exact: true }).click();
    await expect(page).toHaveURL(/\/Administration\/Security\/Roles\?QString1=1$/u);
    await expect(page.getByRole("region", { name: "Role action permissions" })).toBeVisible();
});

test("generic pager changes actual displayed rows for large datasets and selected page size", async ({ page }) =>
{
    const requests: string[] = [];
    await prepare(page, requests);
    await page.goto("/UTCLSDM/menu/801001");
    await expect(page.getByText("Added by manager").last()).toBeVisible();
    await expect(page.getByText("Record 11")).not.toBeVisible();
    const pages = page.getByRole("navigation", { name: "Pages" });
    await pages.getByRole("button", { name: "Next Page" }).click();
    await expect(page.getByText("Record 11").last()).toBeVisible();
    await pages.getByRole("combobox", { name: "Page Size" }).click();
    await page.getByRole("option", { name: "25 / page" }).click();
    await expect(pages).toContainText("25 / page");
    const viewport = page.getByRole("grid", { name: "New configuration" }).locator("..");
    await viewport.evaluate((element) => { element.scrollTop = element.clientHeight; });
    await expect(page.getByText("Record 11").last()).toBeVisible();
    await expect(page.getByText("Record 26")).not.toBeVisible();
    await pages.getByRole("button", { name: "Next Page" }).click();
    await viewport.evaluate((element) => { element.scrollTop = 0; });
    await expect(page.getByText("Record 26").last()).toBeVisible();
    const sortAmount = page.getByRole("button", { name: /^Sort Amount /u });
    await sortAmount.click();
    await sortAmount.click();
    await pages.getByRole("button", { name: "Page 1", exact: true }).click();
    await expect(page.getByText("Record 36").last()).toBeVisible();
    expect(requests).toContain("EXECUTE:801001-01:801001-01");
});

test("a short DataGrid still fills the workspace, with its pager at the bottom", async ({ page }) =>
{
    await prepare(page, []);
    for (const size of [ { width: 1920, height: 900 }, { width: 1366, height: 650 }, { width: 390, height: 844 } ])
    {
        await page.setViewportSize(size);
        await page.goto("/UTCLSDM/menu/010901");
        await expect(page.getByText("Cash Ledger").last()).toBeVisible();
        const gaps = await page.evaluate(() =>
        {
            const workspace = document.querySelector<HTMLElement>(".application-shell__content")!;
            const bottom = (selector: string): number => document.querySelector(selector)!.getBoundingClientRect().bottom;
            const padding = Number.parseFloat(getComputedStyle(workspace).paddingBottom);
            return {
                card: workspace.getBoundingClientRect().bottom - padding - bottom(".screen-page--data-grid"),
                pager: bottom(".screen-page--data-grid") - bottom('nav[aria-label="Pages"]'),
                overflow: workspace.scrollHeight - workspace.clientHeight,
                // The horizontal scrollbar belongs to the table area, which must reach the pager row.
                table: document.querySelector("[data-grid-viewport]") === null ? 0
                    : document.querySelector('nav[aria-label="Pages"]')!.parentElement!.getBoundingClientRect().top - bottom("[data-grid-viewport]"),
            };
        });
        expect(Math.abs(gaps.table)).toBeLessThanOrEqual(1);
        expect(Math.abs(gaps.card)).toBeLessThanOrEqual(1);
        expect(gaps.pager).toBeGreaterThanOrEqual(0);
        expect(gaps.pager).toBeLessThanOrEqual(32);
        expect(gaps.overflow).toBeLessThanOrEqual(0);
    }
});

test("large DataGrid scrolls inside its table body, keeping page, toolbar and pager fixed", async ({ page }) =>
{
    const requests: string[] = [];
    await prepare(page, requests);
    await page.goto("/UTCLSDM/menu/801001");
    await expect(page.getByText("Added by manager").last()).toBeVisible();
    const pages = page.getByRole("navigation", { name: "Pages" });
    await pages.getByRole("combobox", { name: "Page Size" }).click();
    await page.getByRole("option", { name: "50 / page" }).click();

    const layout = await page.evaluate(() =>
    {
        const outside = document.querySelector<HTMLElement>(".application-shell__content")!;
        const grid = document.querySelector<HTMLElement>('[data-platform-grid] [role="grid"]')!;
        const content = grid.parentElement!;
        const header = grid.querySelector("thead")!;
        const pager = document.querySelector<HTMLElement>('nav[aria-label="Pages"]')!;
        const toolbar = document.querySelector<HTMLElement>('[data-platform-grid] [role="toolbar"]')!;
        const headerTop = header.getBoundingClientRect().top;
        const pagerTop = pager.getBoundingClientRect().top;
        const originalTop = content.scrollTop;
        content.scrollTop = 250;
        const actualTop = content.scrollTop;
        const scrolledHeaderTop = header.getBoundingClientRect().top;
        const scrolledPagerTop = pager.getBoundingClientRect().top;
        content.scrollTop = originalTop;
        return {
            outsideClientHeight: outside.clientHeight,
            outsideScrollHeight: outside.scrollHeight,
            outsideClientWidth: outside.clientWidth,
            outsideScrollWidth: outside.scrollWidth,
            innerClientHeight: content.clientHeight,
            innerScrollHeight: content.scrollHeight,
            actualTop,
            scrollBottom: content.getBoundingClientRect().bottom,
            headerTop, scrolledHeaderTop,
            pagerTop, scrolledPagerTop,
            pagerBottom: pager.getBoundingClientRect().bottom,
            toolbarTop: toolbar.getBoundingClientRect().top,
            viewportBottom: outside.getBoundingClientRect().bottom,
        };
    });
    expect(layout.outsideScrollHeight).toBeLessThanOrEqual(layout.outsideClientHeight + 2);
    expect(layout.outsideScrollWidth).toBeLessThanOrEqual(layout.outsideClientWidth + 2);
    expect(layout.innerScrollHeight).toBeGreaterThan(layout.innerClientHeight + 300);
    expect(layout.actualTop).toBeGreaterThan(0);
    expect(layout.toolbarTop).toBeGreaterThanOrEqual(0);
    expect(layout.headerTop).toBeGreaterThan(layout.toolbarTop);
    expect(layout.scrolledHeaderTop).toBeCloseTo(layout.headerTop);
    expect(layout.scrolledPagerTop).toBeCloseTo(layout.pagerTop);
    expect(layout.pagerBottom).toBeLessThanOrEqual(layout.viewportBottom);
    expect(layout.scrollBottom).toBeLessThanOrEqual(layout.pagerTop);

    // The mobile workspace should likewise scroll the Grid, not the app shell.
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator("[data-grid-mobile-list]")).toBeVisible();
    const mobile = await page.evaluate(() =>
    {
        const outer = document.querySelector<HTMLElement>(".application-shell__content")!;
        const body = document.querySelector<HTMLElement>("[data-grid-mobile-list]")!;
        const pager = document.querySelector<HTMLElement>('nav[aria-label="Pages"]')!;
        return {
            outerHeight: outer.clientHeight,
            outerScrollHeight: outer.scrollHeight,
            outerWidth: outer.clientWidth,
            outerScrollWidth: outer.scrollWidth,
            bodyHeight: body.clientHeight,
            bodyScrollHeight: body.scrollHeight,
            footerBottom: pager.getBoundingClientRect().bottom,
            viewportBottom: outer.getBoundingClientRect().bottom,
        };
    });
    expect(mobile.outerScrollHeight).toBeLessThanOrEqual(mobile.outerHeight + 2);
    expect(mobile.outerScrollWidth).toBeLessThanOrEqual(mobile.outerWidth + 2);
    expect(mobile.bodyScrollHeight).toBeGreaterThan(mobile.bodyHeight);
    expect(mobile.footerBottom).toBeLessThanOrEqual(mobile.viewportBottom);
});
