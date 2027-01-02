import { expect, test, type Page } from "@playwright/test";

const menus = { outputParameters: {}, tables: {
    Login_Branch_Menus: [
        { Menu_Code: "01", Menu_Name: "Operations / HQ", Menu_Parent_Code: null, Menu_Icon: "FolderIcon", Menu_Is_Last_Level: false, Menu_Sort_Order: "1" },
        { Menu_Code: "0101", Menu_Name: "Product.", Menu_Parent_Code: "01", Menu_Icon: "BoxIcon", Menu_Is_Last_Level: true, Menu_Sort_Order: "2" },
        { Menu_Code: "0201", Menu_Name: "Unassigned Module", Menu_Parent_Code: null, Menu_Icon: null, Menu_Is_Last_Level: true, Menu_Sort_Order: "3" },
        { Menu_Code: "71", Menu_Name: "Administration", Menu_Parent_Code: null, Menu_Icon: "SettingsIcon", Menu_Is_Last_Level: false, Menu_Sort_Order: "9" },
        { Menu_Code: "710301", Menu_Name: "Roles", Menu_Parent_Code: "71", Menu_Icon: "PeopleIcon", Menu_Is_Last_Level: true, Menu_Sort_Order: "1" },
    ],
    Login_Branch_Menus_Actions: [
        { Menu_Code: "0101", Action_Code: "XY", Action_Name: "Approve / Release", Action_Icon: "CheckIcon", Menu_Action_Route: "Product/Approve" },
        { Menu_Code: "0101", Action_Code: "07", Action_Name: "Export.", Action_Icon: "ExportIcon", Menu_Action_Route: "Product/Export" },
        { Menu_Code: "0201", Action_Code: "01", Action_Name: "View All", Action_Icon: null, Menu_Action_Route: "Other/View" },
        { Menu_Code: "710301", Action_Code: "01", Action_Name: "New", Action_Icon: "CircleAddIcon", Menu_Action_Route: "Administration/Security/Roles?QString1=0" },
        { Menu_Code: "710301", Action_Code: "02", Action_Name: "Edit", Action_Icon: "EditIcon", Menu_Action_Route: "DataGrid?QString=710301-02" },
        { Menu_Code: "710301", Action_Code: "03", Action_Name: "Delete", Action_Icon: "TrashIcon", Menu_Action_Route: "DataGrid?QString=710301-03" },
        { Menu_Code: "710301", Action_Code: "04", Action_Name: "View", Action_Icon: "EyeIcon", Menu_Action_Route: "DataGrid?QString=710301-04" },
    ],
} };
type SavedPair = { readonly Role_Menu_Action_Menu_Code: string; readonly Role_Menu_Action_Action_Code: string };
const assigned: Record<number, readonly SavedPair[]> = {
    27: [ { Role_Menu_Action_Menu_Code: "0101", Role_Menu_Action_Action_Code: "XY" } ],
    28: [ { Role_Menu_Action_Menu_Code: "0101", Role_Menu_Action_Action_Code: "07" } ],
};

async function prepare(page: Page, options?: { readonly assignments?: Readonly<Record<number, readonly SavedPair[]>> }): Promise<void>
{
    await page.route("**/TESTAPI/api/Profile/Recent-Menus/Update", async (route) => route.fulfill({
        json: { tables: { Login_Menu_Recent_Update: [ { ReturnVal: 1, ReturnMessage: "Updated" } ] }, outputParameters: {} },
    }));
    await page.addInitScript(() => {
        localStorage.setItem("utclsdm.authentication.token", "role-view-test-token");
        sessionStorage.removeItem("utclsdm.authentication.first-login-password");
    });
    await page.route("**/TESTAPI/api/Login/Session/Initialize", async (route) => route.fulfill({ json: { tables: {
        Login_Session_Details: [ { Login_Display_Name: "Tester", Login_Branch_Code: 4, Login_Password_Changed_At: "2026-10-01T00:00:00Z" } ],
        Login_Branch_List: [ { Branch_Code: 4, Branch_Name: "HQ", Tenant_Code: 1, Tenant_Name: "Company" } ],
    }, outputParameters: {} } }));
    await page.route("**/TESTAPI/api/Login/Branch/Menu", async (route) => route.fulfill({ json: menus }));
    await page.route("**/TESTAPI/api/Home/Initialize", async (route) => route.fulfill({ json: { tables: {
        Tenant_Master_Image: [ { Tenant_Name: "Branch brand", Tenant_Description: "Branch description" } ],
    }, outputParameters: {} } }));
    await page.route("**/TESTAPI/api/Login/Brand/Settings", async (route) => route.fulfill({ json: { tables: { Brand_Settings: [ { Brand_Powered_By_Text: "CITL" } ] }, outputParameters: {} } }));
    // Role selection now uses the common SQL-configured DataGrid rather than a separate picker/list.
    const roleGrid = (action: string): { code: string; rows: Record<string, unknown>[] } => {
        const suffix = action.slice(-2);
        const code = action;
        const base = [
            { code: 27, name: "Admin (HO)", description: "Existing role" },
            { code: 28, name: "Viewer.", description: "Another role" },
        ];
        const rows = base.map((role) => ({
            ...(suffix === "02" ? { ED_Edit: role.code } : suffix === "03" ? { DL_Delete: role.code } : {}),
            "LA_Role Name": role.name,
            LA_Description: role.description,
            CA_Active: true,
        }));
        return { code, rows };
    };
    await page.route("**/TESTAPI/api/System/DataGrid/Initialize", async (route) => {
        const action = String((route.request().postDataJSON() as Record<string, unknown>).ActionQString ?? "");
        const { code, rows } = roleGrid(action);
        await route.fulfill({ json: { tables: { DataGrid_Initialize: [ {
            DataGrid_QString: code,
            DataGrid_Settings_JSON: JSON.stringify({ DataGrid_QString: code, DataGrid_Page_Heading: "Roles",
                DataGrid_Edit_Route: action.endsWith("02") ? "Administration/Security/Roles?QString1=Key" : null }),
            DataGrid_DropDowns_JSON: JSON.stringify([ { DataGrid_DropDown_Value: 0, DataGrid_DropDown_Text: "All" } ]),
            DataGrid_Selected_DropDown_Value: 0,
            DataGrid_Selected_Button_Click: 0,
            DataGrid_Frozen_Cols: 1,
            DataGrid_Columns_JSON: JSON.stringify(Object.keys(rows[0]).map((Field, index) => ({ Ordinal: index + 1, Field, SqlType: "varchar(60)" }))),
        } ] } } });
    });
    await page.route("**/TESTAPI/api/System/DataGrid/Execute", async (route) => {
        const action = String((route.request().postDataJSON() as Record<string, unknown>).ActionQString ?? "");
        const { code, rows } = roleGrid(action);
        await route.fulfill({ json: { tables: { DataGrid_Execute: [ {
            DataGrid_QString: code, DataGrid_Rows_JSON: JSON.stringify(rows), DataGrid_Row_Count: rows.length,
        } ] } } });
    });
    await page.route("**/TESTAPI/api/Administration/Security/Users/Details?*", async (route) => route.fulfill({ json: { tables: {
        Role_Master: [ { Role_Code: 27, Role_Name: "Admin (HO)", Role_Description: "Existing role" }, { Role_Code: 28, Role_Name: "Viewer.", Role_Description: "Another role" } ],
    }, outputParameters: {} } }));
    await page.route("**/TESTAPI/api/Administration/Security/Role/Details?*", async (route) => {
        const code = Number(new URL(route.request().url()).searchParams.get("QString1"));
        await route.fulfill({ json: { tables: {
            Role_Details: [ { Role_Code: code, Role_Name: code === 27 ? "Admin (HO)" : "Viewer.", Role_Description: "Scope / Branch", Role_Branch_Code: 4, Role_Is_Active: true } ],
            Role_Menu_Action_Mapping: options?.assignments?.[code] ?? assigned[code] ?? [],
        }, outputParameters: {} } });
    });
}

test("opening Roles automatically opens its first API action and keeps the common toolbar", async ({ page }) =>
{
    await prepare(page);
    await page.goto("/UTCLSDM/menu/710301");
    await expect(page).toHaveURL(/\/Administration\/Security\/Roles\?QString1=0$/u);
    await expect(page.getByRole("region", { name: "Role form" })).toBeVisible();
    await expect(page.locator(".screen-page > .screen-page__body")).not.toContainText("Choose an action from the toolbar.");
    await expect(page.locator(".common-toolbar__action")).toHaveText([ "New", "Edit", "Delete", "View" ]);
    await expect(page.locator(".common-toolbar__action").first()).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".common-toolbar__action").nth(1)).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByRole("combobox")).toHaveCount(0);
    await expect(page.getByRole("textbox", { name: "Role name" })).toHaveValue("");
    await expect(page.locator(".application-sidebar__brand-copy strong")).toHaveText("Branch brand");
    await expect(page.getByRole("button", { name: "New", exact: true }).locator('[data-icon-name="CircleAddIcon"] svg')).toBeVisible();
    await page.getByRole("navigation", { name: "Application navigation" }).getByText("Roles", { exact: true }).click();
    await expect(page).toHaveURL(/\/Administration\/Security\/Roles\?QString1=0$/u);
    await expect(page.getByRole("textbox", { name: "Role name" })).toHaveValue("");
});

test("Role grids and record forms share a card header with API actions", async ({ page }) =>
{
    await prepare(page);
    await page.goto("/UTCLSDM/menu/710301");
    const card = page.locator(".screen-page--card");
    const toolbar = card.locator(":scope > .common-toolbar");
    const body = card.locator(":scope > .screen-page__body");
    const expectSharedLayout = async (): Promise<void> =>
    {
        await expect(toolbar.locator(".common-toolbar__action")).toHaveText([ "New", "Edit", "Delete", "View" ]);
        await expect(toolbar).toHaveCSS("box-shadow", "none");
        await expect(body).toBeVisible();
        await expect(body.locator(".not-found-page")).toHaveCount(0);
    };

    await expectSharedLayout();
    await expect(toolbar.getByRole("button", { name: "New" })).toHaveAttribute("aria-pressed", "true");
    await toolbar.getByRole("button", { name: "New" }).click();
    await expect(page).toHaveURL(/QString1=0$/u);
    await expect(body.getByRole("textbox", { name: "Role name" })).toBeVisible();
    await expectSharedLayout();

    await toolbar.getByRole("button", { name: "Edit" }).click();
    await expect(toolbar.getByRole("button", { name: "Edit" })).toHaveAttribute("aria-pressed", "true");
    await expect(toolbar.getByRole("button", { name: "New" })).toHaveAttribute("aria-pressed", "false");
    await expect(page).toHaveURL(/QString=710301-02$/u);
    await expect(body.getByRole("toolbar", { name: "Roles actions" })).toBeVisible();
    await expect(body.locator("footer")).toHaveCount(0);
    await expectSharedLayout();
    await body.getByRole("button", { name: "Edit 27" }).click();
    await expect(body.getByRole("textbox", { name: "Role name" })).toHaveValue("Admin (HO)");
    await expect(body.getByRole("heading", { name: "Permissions", exact: true })).toBeVisible();
    await expect(body.locator("footer").getByRole("status")).toHaveText("Unchanged");
    await expectSharedLayout();

    await toolbar.getByRole("button", { name: "View" }).click();
    await expect(toolbar.getByRole("button", { name: "View" })).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/QString=710301-04$/u);
    await expect(body.getByText("Admin (HO)")).toBeVisible();
    await expect(body.getByRole("grid", { name: "Roles" })).toBeVisible();
    await expect(body.locator("footer")).toHaveCount(0);
    await page.goto("/UTCLSDM/Administration/Security/Roles?QString1=27&__view=1");
    await expect(body.getByRole("textbox", { name: "Role name" })).toBeDisabled();
    await expectSharedLayout();

    await toolbar.getByRole("button", { name: "Delete" }).click();
    await expect(toolbar.getByRole("button", { name: "Delete" })).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/QString=710301-03$/u);
    await expect(body.getByRole("grid", { name: "Roles" })).toBeVisible();
    await expect(body.locator("footer")).toHaveCount(0);
    await body.getByRole("button", { name: "Delete 27" }).click();
    await expect(body).toContainText("No record was changed.");
    await expectSharedLayout();
});

test("the configured edit action opens the grid and the shared editor for the selected role", async ({ page }) =>
{
    await prepare(page);
    await page.route("**/TESTAPI/api/Login/Branch/Menu", async (route) => route.fulfill({ json: { ...menus, tables: {
        ...menus.tables,
        Login_Branch_Menus: menus.tables.Login_Branch_Menus.map((item) => item.Menu_Code === "710301"
            ? { ...item, Menu_Icon: "UnsupportedRoleIcon" } : item),
        Login_Branch_Menus_Actions: menus.tables.Login_Branch_Menus_Actions.map((item) => item.Menu_Code === "710301" && item.Action_Code === "02"
            ? { ...item, Action_Name: "Modify" } : item),
    } } }));
    await page.goto("/UTCLSDM/menu/710301");
    await page.getByRole("button", { name: "Modify", exact: true }).click();
    await expect(page).toHaveURL(/\/DataGrid\?QString=710301-02$/u);
    await expect(page.locator('.screen-heading__icon [data-icon-name="EditIcon"] svg')).toBeVisible();
    await expect(page.getByText("Admin (HO)")).toBeVisible();
    await page.getByRole("button", { name: "Edit 27" }).click();
    await expect(page).toHaveURL(/\/Administration\/Security\/Roles\?QString1=27$/u);
    await expect(page.locator(".screen-page--role-form").getByRole("heading", { name: "Modify Role", exact: true })).toBeVisible();
    await expect(page.locator('.screen-heading__icon [data-icon-name="EditIcon"] svg')).toBeVisible();
    await expect(page.getByRole("combobox")).toHaveCount(0);
    const viewer = page.getByRole("region", { name: "Role action permissions" });
    await expect(viewer.getByRole("textbox", { name: "Role name" })).toHaveValue("Admin (HO)");
    await expect(viewer.getByRole("textbox", { name: "Role description" })).toHaveValue("Scope / Branch");
    await expect(viewer.getByRole("checkbox", { name: "Active" })).toBeChecked();
    await expect(viewer.getByText("Operations / HQ")).toBeVisible();
    await expect(viewer.getByRole("checkbox", { name: "Approve / Release" })).toBeChecked();
    await expect(viewer.getByRole("checkbox", { name: "Export." })).not.toBeChecked();
    await expect(viewer.getByRole("checkbox", { name: "View All" })).not.toBeChecked();
    await expect(viewer.locator('[data-icon-name="ExportIcon"] svg')).toBeVisible();
    await expect(viewer.getByText("1 of 7 actions selected")).toBeVisible();
});

test("Role record uses its separate editor without a legacy picker; menus use only database icons", async ({ page }) =>
{
    await prepare(page);
    await page.goto("/UTCLSDM/Administration/Security/Roles?QString1=27");
    await expect(page.getByRole("textbox", { name: "Role name" })).toHaveValue("Admin (HO)");
    await expect(page.locator(".roles-editor__picker")).toHaveCount(0);
    const search = page.getByRole("searchbox", { name: "Search menus and actions" });
    await search.fill("Export.");
    await page.getByRole("button", { name: "Clear search", exact: true }).click();
    await expect(search).toHaveValue("");

    const nav = page.getByRole("navigation", { name: "Application navigation" });
    await expect(nav.locator('[data-icon-name="SettingsIcon"] svg')).toBeVisible();
    await expect(nav.locator('[data-icon-name="PeopleIcon"] svg')).toBeVisible();
    const menuSpacing = await nav.locator('.ant-menu-item-icon:has([data-icon-name="SettingsIcon"]) + .ant-menu-title-content').evaluate((label) =>
        label.getBoundingClientRect().left - label.previousElementSibling!.getBoundingClientRect().right);
    expect(menuSpacing).toBeCloseTo(12);
    await expect(page.locator(".application-sidebar").getByText("Branch brand", { exact: true })).toHaveCount(1);
    await expect(nav.locator(".ant-menu-submenu-title").first()).toBeVisible();
    await nav.getByRole("menuitem", { name: "Operations / HQ" }).click();
    await expect(nav.getByRole("menuitem", { name: "Product." })).toBeVisible();
    const noIcon = nav.getByRole("menuitem", { name: "Unassigned Module" });
    await expect(noIcon.locator(".menu-glyph")).toHaveCount(0);

    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await page.getByRole("button", { name: "Edit 28" }).click();
    await expect(page.getByRole("textbox", { name: "Role name" })).toHaveValue("Viewer.");
});

test("role checkbox changes submit one complete dynamic TVP mapping and show the exact DB result", async ({ page }) =>
{
    await prepare(page);
    let payload: Record<string, unknown> | null = null;
    await page.route("**/TESTAPI/api/Administration/Security/Role/Save", async (route) => {
        payload = route.request().postDataJSON() as Record<string, unknown>;
        await route.fulfill({ json: { tables: { sp_Role_Master: [ { ReturnVal: 1, ReturnType: "success", ReturnMessage: "Permissions saved.|Admin (HO)" } ] } } });
    });
    await page.goto("/UTCLSDM/Administration/Security/Roles?QString1=27");
    const viewer = page.getByRole("region", { name: "Role action permissions" });
    await viewer.getByRole("textbox", { name: "Role name" }).fill("Updated (HO).");
    await viewer.getByRole("textbox", { name: "Role description" }).fill("Changed / Scope.");
    await viewer.getByRole("checkbox", { name: "Active" }).uncheck();
    await viewer.getByRole("checkbox", { name: "Export." }).check();
    await viewer.getByRole("checkbox", { name: "Approve / Release" }).uncheck();
    await expect(page.getByRole("button", { name: "Update", exact: true })).toBeEnabled();
    await page.getByRole("button", { name: "Update", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Permissions saved.", exact: true })).toBeVisible();
    await expect(page.getByRole("dialog").locator("strong.operation-dialog__value")).toHaveText("Admin (HO)");
    expect(payload).toMatchObject({
        Role_Code: 27, Role_Name: "Updated (HO).", Role_Description: "Changed / Scope.", Role_Is_Active: false,
        Role_Menu_Action_Mapping: [ { Menu_Code: "0101", Action_Code: "07" } ],
    });
});

test("QString1=0 creates a new role with blank fields, selected actions and one Save request", async ({ page }) =>
{
    await prepare(page);
    let detailRequests = 0;
    let saveRequests = 0;
    let payload: Record<string, unknown> | null = null;
    let authorization: string | undefined;
    const saveResponse = Promise.withResolvers<void>();
    await page.route("**/TESTAPI/api/Administration/Security/Role/Details?*", async (route) => {
        detailRequests++;
        await route.fulfill({ status: 500, json: { message: "Role details should not be fetched on new" } });
    });
    await page.route("**/TESTAPI/api/Administration/Security/Role/Save", async (route) => {
        saveRequests++;
        payload = route.request().postDataJSON() as Record<string, unknown>;
        authorization = route.request().headers().authorization;
        await saveResponse.promise;
        await route.fulfill({ json: { tables: { sp_Role_Master: [ { ReturnVal: 1, ReturnType: "success", ReturnMessage: "Role created.|New role." } ] } } });
    });
    await page.goto("/UTCLSDM/Administration/Security/Roles?QString1=0");
    const card = page.locator(".screen-page--card.screen-page--role-form");
    const header = card.getByRole("toolbar", { name: "Screen actions" });
    const form = card.getByRole("region", { name: "Role action permissions" });
    const footer = card.locator("footer");
    const status = footer.getByRole("status");
    const reset = footer.getByRole("button", { name: "Reset" });
    const save = footer.getByRole("button", { name: "Save", exact: true });
    const name = form.getByRole("textbox", { name: "Role name", exact: true });
    const description = form.getByRole("textbox", { name: "Role description" });
    await expect(header.getByRole("heading", { name: "Create Role" })).toBeVisible();
    await expect(header.getByRole("button", { name: "New" })).toHaveAttribute("aria-pressed", "true");
    const matrix = form.getByRole("table", { name: "Screen permissions" });
    const matrixHeader = matrix.locator(".role-matrix__head");
    await expect(matrixHeader).toHaveCSS("box-shadow", "none");
    await expect(matrixHeader).toHaveCSS("font-family", /Outfit Variable/u);
    await expect(name).toHaveCSS("font-family", /Outfit Variable/u);
    const columns = await matrix.evaluate((table) => {
        const bounds = (row: Element) => Array.from(row.children, (cell) => {
            const { left, width } = cell.getBoundingClientRect();
            return { left, width };
        });
        return { header: bounds(table.querySelector(".role-matrix__head")!), row: bounds(table.querySelector(".role-matrix__row")!) };
    });
    expect(columns.row).toEqual(columns.header);
    await expect(page.locator(".application-header__title")).toBeHidden();
    await expect(page.locator(".application-header__user-name")).toBeHidden();
    await expect(page.getByRole("button", { name: "Open account menu" })).toBeVisible();
    await expect(footer.getByRole("button")).toHaveText([ "Save", "Reset" ]);
    await expect(footer.locator(".ant-btn-icon svg")).toHaveCount(2);
    await expect(status).toHaveText("Unchanged");
    await expect(name).toHaveValue("");
    await expect(name).toHaveJSProperty("required", true);
    await expect(name).toHaveJSProperty("maxLength", 25);
    await expect(form.locator("label.ant-form-item-required")).toHaveText("Role name");
    await expect(description).toHaveValue("");
    await expect(description).toHaveJSProperty("maxLength", 60);
    await expect(form.getByRole("checkbox", { name: "Active", exact: true })).toBeChecked();
    await expect(form.getByRole("checkbox", { name: "Approve / Release" })).not.toBeChecked();
    await expect(form.getByText("Inactive roles cannot be used")).toBeHidden();
    await save.click();
    await expect(form.getByText("Role name is required.")).toBeVisible();
    await expect(name).toBeFocused();
    await name.fill(" AB ");
    await save.click();
    await expect(form.getByText("Role name must be at least 3 characters.")).toBeVisible();
    expect(saveRequests).toBe(0);
    await expect(name.locator("..").getByText(/^4\s*\/\s*25$/u)).toBeVisible();
    await form.getByRole("button", { name: "Clear role name" }).press("Space");
    await expect(name).toHaveValue("");
    await expect(name.locator("..").getByText(/^0\s*\/\s*25$/u)).toBeVisible();
    await description.fill("x".repeat(65));
    await expect(description).toHaveValue("x".repeat(60));
    await expect(description.locator("..").getByText(/^60\s*\/\s*60$/u)).toBeVisible();
    await form.getByRole("button", { name: "Clear role description" }).click();
    await expect(description).toHaveValue("");
    await description.fill("Discard these changes.");
    await form.getByRole("checkbox", { name: "Approve / Release" }).check();
    await form.getByRole("checkbox", { name: "Active", exact: true }).uncheck();
    await expect(form.getByRole("checkbox", { name: "Inactive", exact: true })).not.toBeChecked();
    await reset.click();
    await expect(name).toHaveValue("");
    await expect(description).toHaveValue("");
    await expect(form.getByRole("checkbox", { name: "Approve / Release" })).not.toBeChecked();
    await expect(form.getByRole("checkbox", { name: "Active" })).toBeChecked();
    await expect(form.getByText("Role name is required.")).toBeHidden();
    await expect(status).toHaveText("Unchanged");
    await name.fill("New role.");
    await description.fill("Example / Test.");
    await form.getByRole("checkbox", { name: "Approve / Release" }).check();
    await form.getByRole("checkbox", { name: "Export." }).check();
    await form.getByRole("checkbox", { name: "Active" }).uncheck();
    await save.click();
    try
    {
        await expect(status).toHaveText("Unsaved changes");
        await expect(save).toBeDisabled();
        await expect(reset).toBeDisabled();
    }
    finally
    {
        saveResponse.resolve();
    }
    await expect(page.getByRole("dialog", { name: "Role created.", exact: true })).toBeVisible();
    expect(authorization).toBe("Bearer role-view-test-token");
    expect(payload).toEqual({
        Role_Code: 0, Role_Name: "New role.", Role_Description: "Example / Test.", Role_Is_Active: false,
        Role_Menu_Action_Mapping: [
            { Menu_Code: "0101", Action_Code: "XY" },
            { Menu_Code: "0101", Action_Code: "07" },
        ],
    });
    await page.getByRole("dialog").getByRole("button", { name: "OK" }).click();
    await expect(status).toHaveText("Saved");
    await expect(save).toBeDisabled();
    expect(detailRequests).toBe(0);
    expect(saveRequests).toBe(1);
    await footer.getByRole("button", { name: "Create another" }).click();
    await expect(form.getByRole("textbox", { name: "Role name" })).toHaveValue("");
    await expect(form.getByRole("checkbox", { name: "Approve / Release" })).not.toBeChecked();
    await expect(status).toHaveText("Unchanged");
});

test("expanded permissions scroll inside the list and the footer scrolls with New Role", async ({ page }) =>
{
    await prepare(page);
    await page.setViewportSize({ width: 390, height: 620 });
    const extraScreens = Array.from({ length: 28 }, (_, index) => ({
        ...menus.tables.Login_Branch_Menus[1], Menu_Code: `01${String(index + 2).padStart(2, "0")}`, Menu_Name: `Permission screen ${index + 1}`,
    }));
    await page.route("**/TESTAPI/api/Login/Branch/Menu", async (route) => route.fulfill({ json: { tables: {
        Login_Branch_Menus: [ ...menus.tables.Login_Branch_Menus, ...extraScreens ],
        Login_Branch_Menus_Actions: [ ...menus.tables.Login_Branch_Menus_Actions, ...extraScreens.map((screen) => ({
            ...menus.tables.Login_Branch_Menus_Actions[1], Menu_Code: screen.Menu_Code,
        })) ],
    } } }));
    await page.goto("/UTCLSDM/Administration/Security/Roles?QString1=0");
    const panel = page.getByRole("region", { name: "Permissions list" });
    const overflow = () => panel.evaluate((element) => element.scrollHeight - element.clientHeight);
    await page.getByRole("button", { name: "Collapse all" }).click();
    await expect.poll(overflow).toBe(0);
    await panel.getByRole("button", { name: "Expand Operations / HQ" }).click();
    await expect.poll(overflow).toBeGreaterThan(100);
    await panel.focus();
    await page.keyboard.press("PageDown");
    await expect.poll(() => panel.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    await page.keyboard.press("End");
    await expect.poll(async () => (await overflow()) - (await panel.evaluate((element) => element.scrollTop))).toBeLessThan(2);

    const footer = page.locator(".form-footer");
    await expect(footer).toHaveCSS("position", "static");
    const scrolled = await page.locator(".application-shell__content").evaluate((main) => {
        const bar = main.querySelector(".form-footer")!;
        main.scrollTop = 0;
        const top = bar.getBoundingClientRect().top;
        main.scrollTop = 120;
        return { offset: main.scrollTop, moved: top - bar.getBoundingClientRect().top };
    });
    expect(scrolled.offset).toBeGreaterThan(0);
    expect(scrolled.moved).toBeCloseTo(scrolled.offset, 0);
});

test("the Role box fills the screen down to the footer with both cards side by side", async ({ page }) =>
{
    await prepare(page);
    await page.setViewportSize({ width: 1366, height: 700 });
    await page.goto("/UTCLSDM/Administration/Security/Roles?QString1=0");
    await expect(page.getByRole("heading", { name: "Role details", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Permissions", exact: true })).toBeVisible();
    const layout = await page.locator(".application-shell__content").evaluate((content) => {
        const box = (selector: string) => content.querySelector(selector)!.getBoundingClientRect();
        return {
            overflow: content.scrollHeight - content.clientHeight,
            gap: content.getBoundingClientRect().bottom - box(".screen-page--card").bottom,
            footerGap: box(".screen-page--card").bottom - box(".form-footer").bottom,
            cardTops: box(".roles-editor__panel--details").top - box(".roles-editor__panel--access").top,
        };
    });
    expect(layout.overflow).toBe(0);
    expect(layout.gap).toBeCloseTo(14, 0);
    expect(layout.footerGap).toBeCloseTo(0, 0);
    expect(layout.cardTops).toBeCloseTo(0, 0);
});

test("failed New Role Save preserves the draft and hides server details", async ({ page }) =>
{
    await prepare(page);
    await page.route("**/TESTAPI/api/Administration/Security/Role/Save", async (route) => route.fulfill({
        status: 500, json: { message: "SQL exception in Role_Master" },
    }));
    await page.goto("/UTCLSDM/Administration/Security/Roles?QString1=0");
    const roleName = page.getByRole("textbox", { name: "Role name" });
    const permission = page.getByRole("checkbox", { name: "Approve / Release" });
    const save = page.getByRole("button", { name: "Save", exact: true });
    await roleName.fill("Draft Role");
    await permission.check();
    await save.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Could not update role permissions.");
    await expect(dialog.getByText("SQL exception in Role_Master")).toBeHidden();
    await dialog.getByRole("button", { name: "OK" }).click();
    await expect(page.locator(".form-footer").getByRole("status")).toHaveText("Unsaved changes");
    await expect(roleName).toHaveValue("Draft Role");
    await expect(permission).toBeChecked();
    await expect(save).toBeEnabled();
});

test("the database-provided New action switches an existing role to a clean Create form", async ({ page }) =>
{
    await prepare(page);
    await page.goto("/UTCLSDM/menu/710301");
    await page.getByRole("button", { name: "New", exact: true }).click();
    await expect(page).toHaveURL(/\/Administration\/Security\/Roles\?QString1=0$/u);
    const form = page.getByRole("region", { name: "Role action permissions" });
    await expect(form.getByRole("textbox", { name: "Role name" })).toHaveValue("");
    await expect(form.getByRole("textbox", { name: "Role description" })).toHaveValue("");
    await expect(form.getByRole("checkbox", { name: "Approve / Release" })).not.toBeChecked();
    await expect(page.getByRole("button", { name: "Save", exact: true })).toBeVisible();
});

test("editing just the role name retains every originally checked permission", async ({ page }) =>
{
    await prepare(page);
    let payload: Record<string, unknown> | null = null;
    await page.route("**/TESTAPI/api/Administration/Security/Role/Save", async (route) => {
        payload = route.request().postDataJSON() as Record<string, unknown>;
        await route.fulfill({ json: { tables: { sp_Role_Master: [ { ReturnVal: 1, ReturnType: "success", ReturnMessage: "Updated." } ] } } });
    });
    await page.goto("/UTCLSDM/Administration/Security/Roles?QString1=27");
    const form = page.getByRole("region", { name: "Role action permissions" });
    await form.getByRole("textbox", { name: "Role name" }).fill("Renamed Role.");
    await page.getByRole("button", { name: "Update", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Updated.", exact: true })).toBeVisible();
    expect(payload).toMatchObject({ Role_Code: 27, Role_Name: "Renamed Role.", Role_Description: "Scope / Branch",
        Role_Is_Active: true, Role_Menu_Action_Mapping: [ { Menu_Code: "0101", Action_Code: "XY" } ] });
});

test("the Edit action returns to the grid and Reset restores original grants", async ({ page }) =>
{
    await prepare(page);
    await page.goto("/UTCLSDM/Administration/Security/Roles?QString1=27");
    const viewer = page.getByRole("region", { name: "Role action permissions" });
    await viewer.getByRole("checkbox", { name: "Export." }).check();
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(viewer.getByRole("checkbox", { name: "Export." })).not.toBeChecked();
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await expect(page).toHaveURL(/\/DataGrid\?QString=710301-02$/u);
    await page.getByRole("button", { name: "Edit 28" }).click();
    await expect(page).toHaveURL(/QString1=28/u);
    await expect(viewer.getByRole("checkbox", { name: "Approve / Release" })).not.toBeChecked();
    await expect(viewer.getByRole("checkbox", { name: "Export." })).toBeChecked();
});

test("View remains read-only and Delete makes no unsupported backend write", async ({ page }) =>
{
    await prepare(page);
    let postCount = 0;
    await page.route("**/TESTAPI/api/Administration/Security/Role/Save", async (route) => {
        postCount++;
        await route.fulfill({ status: 500 });
    });
    await page.goto("/UTCLSDM/menu/710301");
    await page.getByRole("button", { name: "View", exact: true }).click();
    await expect(page).toHaveURL(/\/DataGrid\?QString=710301-04$/u);
    await expect(page.getByText("Admin (HO)")).toBeVisible();
    await page.goto("/UTCLSDM/Administration/Security/Roles?QString1=27&__view=1");
    await expect(page).toHaveURL(/__view=1/u);
    await expect(page.getByRole("textbox", { name: "Role name" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Update", exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page).toHaveURL(/\/DataGrid\?QString=710301-03$/u);
    await page.getByRole("button", { name: "Delete 27" }).click();
    await expect(page.getByText(/No record was changed/u)).toBeVisible();
    expect(postCount).toBe(0);
});

test("an incomplete catalog cannot overwrite grants omitted from current user's menu list", async ({ page }) =>
{
    await prepare(page, { assignments: { 27: [ { Role_Menu_Action_Menu_Code: "9999", Role_Menu_Action_Action_Code: "88" } ] } });
    let saves = 0;
    await page.route("**/TESTAPI/api/Administration/Security/Role/Save", async (route) => {
        saves++;
        await route.fulfill({ status: 500 });
    });
    await page.goto("/UTCLSDM/Administration/Security/Roles?QString1=27");
    await expect(page.getByText(/assigned action\(s\) are absent/u)).toBeVisible();
    await expect(page.getByRole("button", { name: "Update", exact: true })).toBeDisabled();
    expect(saves).toBe(0);
});

test("failed database save keeps the user's selection for correction", async ({ page }) =>
{
    await prepare(page);
    await page.route("**/TESTAPI/api/Administration/Security/Role/Save", async (route) => route.fulfill({
        json: { outputParameters: { ResultVal: -1, ResultType: "error", ResultMessage: "Change rejected.|No access" } },
    }));
    await page.goto("/UTCLSDM/Administration/Security/Roles?QString1=27");
    const checkbox = page.getByRole("region", { name: "Role action permissions" }).getByRole("checkbox", { name: "Export." });
    await checkbox.check();
    await page.getByRole("button", { name: "Update", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Change rejected.", exact: true })).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: "OK" }).click();
    await expect(checkbox).toBeChecked();
});
