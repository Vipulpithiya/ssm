import { expect, test, type BrowserContext } from "@playwright/test";
import { showBranchSwitcher } from "./branchSwitcher";

type Persona = "admin" | "editor" | "viewer" | "deleter";
const logins = { admin: 1, editor: 2, viewer: 3, deleter: 4 };
function token(persona: Persona, branch: number): string
{
    return `test.${Buffer.from(JSON.stringify({ Session_Login_ID: logins[persona], Session_Branch_Code: branch,
        Session_Tenant_Code: branch, exp: 4102444800 })).toString("base64url")}.signature`;
}
const roleRoute = "Administration/Security/Roles?QString1=0";
const editTemplate = "Admin/Role/RoleMaster?QString1=Key";

async function fixture(context: BrowserContext, persona: Persona, branch: number, saveStatus = 200)
{
    await showBranchSwitcher(context);
    const writes: Array<{ token: string; body: Record<string, unknown> }> = [];
    const reads: string[] = [];
    // Every API request is intercepted, including failures and writes: no test can mutate UTCLSDMAPI.
    await context.route("**/TESTAPI/**", async (route) =>
    {
        const request = route.request();
        const url = new URL(request.url());
        const bearer = request.headers()["authorization"]?.replace(/^Bearer /u, "") ?? token(persona, branch);
        const claims = JSON.parse(Buffer.from(bearer.split(".")[1]!, "base64url").toString()) as { Session_Login_ID: number; Session_Branch_Code: number };
        const activePersona = Object.entries(logins).find(([, id]) => id === claims.Session_Login_ID)![0] as Persona;
        const activeBranch = claims.Session_Branch_Code;
        const roleCode = activeBranch * 10 + 7;
        const allowed = activePersona === "admin" ? [ "01", "02", "03", "04" ]
            : activePersona === "editor" ? [ "02", "04" ] : activePersona === "viewer" ? [ "04" ] : [ "03" ];
        const actions = [ [ "01", "New", roleRoute ], [ "02", "Edit", "DataGrid?QString=710301-02" ],
            [ "03", "Delete", "DataGrid?QString=710301-03" ], [ "04", "View", "DataGrid?QString=710301-04" ] ]
            .filter(([code]) => allowed.includes(code!)).map(([Action_Code, Action_Name, Menu_Action_Route]) => ({
                Menu_Code: "710301", Action_Code, Action_Name, Menu_Action_Route, Action_Icon: null,
            }));
        const respond = (tables: Record<string, unknown>) => route.fulfill({ json: { tables, outputParameters: {} } });
        if (url.pathname.endsWith("/Login/Session/Initialize")) return respond({
            Login_Session_Details: [ { Login_Display_Name: activePersona, Login_Branch_Code: activeBranch, Login_Password_Changed_At: "2026-10-01" } ],
            Login_Branch_List: [ 4, 5 ].map(code => ({ Branch_Code: code, Branch_Name: `Branch ${code}`, Tenant_Code: code, Tenant_Name: `Tenant ${code}` })),
        });
        if (url.pathname.endsWith("/Login/Branch/Menu")) return respond({
            Login_Branch_Menus: [
                { Menu_Code: "710301", Menu_Name: "Roles", Menu_Is_Last_Level: true },
                { Menu_Code: "0101", Menu_Name: "Product", Menu_Is_Last_Level: true },
            ],
            Login_Branch_Menus_Actions: [ ...actions, { Menu_Code: "0101", Action_Code: "04", Action_Name: "Read product", Menu_Action_Route: "Product/View" } ],
        });
        if (url.pathname.endsWith("/Login/Brand/Settings")) return respond({ Brand_Settings: [] });
        if (url.pathname.endsWith("/Profile/Recent-Menus/Update")) return respond({ Login_Menu_Recent_Update: [ { ReturnVal: 1 } ] });
        if (url.pathname.endsWith("/Home/Initialize")) return respond({ Home_Page_User: [] });
        if (url.pathname.endsWith("/Home/Activity")) return respond({});
        if (url.pathname.endsWith("/Login/Branch/Switch"))
        {
            const next = Number(request.postDataJSON().Branch_Code);
            return route.fulfill({ json: { success: true, token: token(activePersona, next), data: {
                tables: { Login_Branch_Switch: [ { ReturnVal: 1, Session_Branch_Code: next, Session_Tenant_Code: next } ] }, outputParameters: {},
            } } });
        }
        if (url.pathname.endsWith("/System/DataGrid/Initialize") || url.pathname.endsWith("/System/DataGrid/Execute"))
        {
            const code = String(request.postDataJSON().ActionQString);
            reads.push(`${activePersona}:${activeBranch}:${code}`);
            if (!actions.some(a => a.Menu_Action_Route === `DataGrid?QString=${code}`)) return route.fulfill({ status: 403, json: { error: "Not authorized" } });
            const rows = [ { ...(code.endsWith("-02") ? { ED_Edit: roleCode } : code.endsWith("-03") ? { DL_Delete: roleCode } : {}),
                "LA_Role Name": `Role branch ${activeBranch}`, CA_Active: true } ];
            if (url.pathname.endsWith("/Initialize")) return respond({ DataGrid_Initialize: [ {
                DataGrid_QString: code,
                DataGrid_Settings_JSON: JSON.stringify({ DataGrid_QString: code, DataGrid_Page_Heading: "Roles", DataGrid_Edit_Route: editTemplate }),
                DataGrid_DropDowns_JSON: JSON.stringify([ { DataGrid_DropDown_Value: 0, DataGrid_DropDown_Text: "All" } ]),
                DataGrid_Selected_DropDown_Value: 0, DataGrid_Selected_Button_Click: 0, DataGrid_Frozen_Cols: 0,
                DataGrid_Columns_JSON: JSON.stringify(Object.keys(rows[0]!).map((Field,index) => ({ Field, Ordinal: index+1 }))),
            } ] });
            return respond({ DataGrid_Execute: [ { DataGrid_QString: code, DataGrid_Rows_JSON: JSON.stringify(rows), DataGrid_Row_Count: rows.length } ] });
        }
        if (url.pathname.endsWith("/Administration/Security/Role/Details"))
        {
            if (activePersona !== "admin" && activePersona !== "editor") return route.fulfill({ status: 403, json: { error: "Not authorized" } });
            return respond({ Role_Details: [ { Role_Code: roleCode, Role_Name: `Role branch ${activeBranch}`, Role_Description: "Existing role",
                Role_Branch_Code: activeBranch, Role_Is_Active: true } ],
            Role_Menu_Action_Mapping: [ { Role_Menu_Action_Menu_Code: "0101", Role_Menu_Action_Action_Code: "04" } ] });
        }
        if (url.pathname.endsWith("/Administration/Security/Role/Save"))
        {
            writes.push({ token: bearer, body: request.postDataJSON() });
            if (saveStatus !== 200) return route.fulfill({ status: saveStatus, json: { message: "SQL procedure database internal failure" } });
            return respond({ sp_Role_Master: [ { ReturnVal: 1, ReturnType: "S", ReturnMessage: `Saved for branch ${activeBranch}.` } ] });
        }
        return route.fulfill({ status: 403, json: { error: "Endpoint not allowed in isolated regression." } });
    });
    await context.addInitScript(value => { localStorage.setItem("utclsdm.authentication.token", value); }, token(persona, branch));
    return { writes, reads };
}

for (const branch of [ 4, 5 ])
{
    test(`administrator Save uses branch ${branch}'s token and complete permission mapping`, async ({ context, page }) =>
    {
        const { writes } = await fixture(context, "admin", branch);
        await page.goto("/UTCLSDM/menu/710301");
        const form = page.getByRole("region", { name: "Role action permissions" });
        await form.getByRole("textbox", { name: "Role name" }).fill(`Created branch ${branch}`);
        await form.getByRole("checkbox", { name: "Read product", exact: true }).check();
        await form.getByRole("button", { name: "Save", exact: true }).click();
        await expect(page.getByRole("dialog", { name: `Saved for branch ${branch}.`, exact: true })).toBeVisible();
        expect(writes).toEqual([ { token: token("admin", branch), body: {
            Role_Code: 0, Role_Name: `Created branch ${branch}`, Role_Description: "", Role_Is_Active: true,
            Role_Menu_Action_Mapping: [ { Menu_Code: "0101", Action_Code: "04" } ],
        } } ]);
    });

    test(`edit-only user can Edit and Save the existing role in branch ${branch} without New`, async ({ context, page }) =>
    {
        const { writes } = await fixture(context, "editor", branch);
        await page.goto("/UTCLSDM/menu/710301");
        await page.getByRole("button", { name: `Edit ${branch * 10 + 7}`, exact: true }).click();
        const form = page.getByRole("region", { name: "Role action permissions" });
        await expect(form.getByRole("textbox", { name: "Role name" })).toHaveValue(`Role branch ${branch}`);
        await expect(page.locator(".screen-page--role-form").getByRole("heading", { name: "Edit Role" })).toBeVisible();
        await expect(page.locator(".common-toolbar").getByRole("button", { name: "New", exact: true })).toHaveCount(0);
        await page.reload();
        await expect(form.getByRole("textbox", { name: "Role name" })).toHaveValue(`Role branch ${branch}`);
        await form.getByRole("textbox", { name: "Role name" }).fill(" ");
        await form.getByRole("button", { name: "Update", exact: true }).click();
        expect(writes).toHaveLength(0);
        await form.getByRole("textbox", { name: "Role name" }).fill(`Edited branch ${branch}`);
        await form.getByRole("button", { name: "Update", exact: true }).click();
        await expect(page.getByRole("dialog", { name: `Saved for branch ${branch}.`, exact: true })).toBeVisible();
        expect(writes[0]?.token).toBe(token("editor", branch));
        expect(writes[0]?.body).toMatchObject({ Role_Code: branch * 10 + 7, Role_Name: `Edited branch ${branch}`,
            Role_Menu_Action_Mapping: [ { Menu_Code: "0101", Action_Code: "04" } ] });
    });
}

test("view-only and delete-only personas cannot send Save or Delete mutations", async ({ browser }) =>
{
    for (const persona of [ "viewer", "deleter" ] as const)
    {
        const context = await browser.newContext();
        const { writes } = await fixture(context, persona, 4);
        const page = await context.newPage();
        await page.goto("/UTCLSDM/menu/710301");
        await expect(page.getByText("Role branch 4", { exact: true })).toBeVisible();
        await expect(page.getByRole("button", { name: /Save (role|permissions)/u })).toHaveCount(0);
        if (persona === "deleter")
        {
            await page.getByRole("button", { name: "Delete 47", exact: true }).click();
            await expect(page.getByText(/No record was changed/u)).toBeVisible();
        }
        expect(writes).toHaveLength(0);
        await context.close();
    }
});

test("a token replacement in another tab refreshes the current branch and action grants", async ({ context, page }) =>
{
    await fixture(context, "admin", 4);
    await page.goto("/UTCLSDM/DataGrid?QString=710301-04");
    await expect(page.getByText("Role branch 4", { exact: true })).toBeVisible();
    await context.route("**/UTCLSDM/storage-fixture", route => route.fulfill({ contentType: "text/html", body: "<p>Storage fixture</p>" }));
    const other = await context.newPage();
    await other.goto("/UTCLSDM/storage-fixture");
    await other.evaluate(value => { localStorage.setItem("utclsdm.authentication.token", value); }, token("viewer", 5));
    await expect(page.getByRole("button", { name: "Change current branch" })).toHaveAttribute("title", "Branch 5");
    await expect(page.getByText("Role branch 5", { exact: true })).toBeVisible();
    await expect(page.getByText("Role branch 4", { exact: true })).toHaveCount(0);
    await expect(page.locator(".common-toolbar__action")).toHaveText([ "View" ]);
});

test("Save failures keep entered values and hide internal server details", async ({ context, page }) =>
{
    const { writes } = await fixture(context, "admin", 5, 500);
    await page.goto("/UTCLSDM/menu/710301");
    await page.getByRole("textbox", { name: "Role name" }).fill("Preserve this value");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Could not update role permissions.", exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog).not.toContainText(/SQL|procedure|database|internal/iu);
    await dialog.getByRole("button", { name: "OK" }).click();
    await expect(page.getByRole("textbox", { name: "Role name" })).toHaveValue("Preserve this value");
    expect(writes).toHaveLength(1);
});

test("branch switching reloads existing roles and preserves each user's exact grants", async ({ browser }) =>
{
    for (const persona of [ "editor", "viewer", "deleter" ] as const)
    {
        const context = await browser.newContext();
        const { writes, reads } = await fixture(context, persona, 4);
        const page = await context.newPage();
        await page.goto("/UTCLSDM/menu/710301");
        await expect(page.getByText("Role branch 4", { exact: true })).toBeVisible();
        await page.getByRole("button", { name: "Change current branch" }).click();
        await page.getByRole("menuitem", { name: /Branch 5/u }).click();
        await expect(page.getByRole("button", { name: "Change current branch" })).toHaveAttribute("title", "Branch 5");
        await page.getByRole("navigation", { name: "Application navigation" }).getByText("Roles", { exact: true }).click();
        await expect(page.getByText("Role branch 5", { exact: true })).toBeVisible();
        await expect(page.getByText("Role branch 4", { exact: true })).toHaveCount(0);
        await expect(page.locator(".common-toolbar__action")).toHaveText(
            persona === "editor" ? [ "Edit", "View" ] : persona === "viewer" ? [ "View" ] : [ "Delete" ]);
        if (persona === "editor")
        {
            await page.getByRole("button", { name: "Edit 57", exact: true }).click();
            await expect(page.getByRole("textbox", { name: "Role name" })).toHaveValue("Role branch 5");
        }
        expect(reads.some(value => value.startsWith(`${persona}:5:`))).toBe(true);
        expect(writes).toHaveLength(0);
        await context.close();
    }
});

test("forged record state cannot turn View permission or another URL into an editor", async ({ browser }) =>
{
    for (const persona of [ "viewer", "editor" ] as const)
    {
        const context = await browser.newContext();
        const { writes } = await fixture(context, persona, 4);
        const page = await context.newPage();
        await page.goto("/UTCLSDM/menu/710301");
        await expect(page.getByText("Role branch 4", { exact: true })).toBeVisible();
        await page.evaluate(({actionCode, path}) => {
            history.replaceState({ usr: { gridRecord: {menuCode: "710301", actionCode, key: "47"} } }, "", path);
        }, {actionCode: persona === "viewer" ? "04" : "02", path: persona === "viewer"
            ? "/UTCLSDM/Admin/Role/RoleMaster?QString1=47" : "/UTCLSDM/Admin/Role/RoleMaster?QString1=48"});
        await page.reload();
        await expect(page.locator(".not-found-page__code")).toHaveText("404");
        await expect(page.getByRole("button", { name: /Save (role|permissions)/u })).toHaveCount(0);
        expect(writes).toHaveLength(0);
        await context.close();
    }
});

test("a late Save response cannot restore the previous user's token or show its result", async ({ context, page }) =>
{
    await fixture(context, "admin", 4);
    let finish!: () => Promise<void>;
    let started!: () => void;
    const pending = new Promise<void>(resolve => { started = resolve; });
    await context.route("**/TESTAPI/api/Administration/Security/Role/Save", async route => {
        finish = () => route.fulfill({ headers: { "x-renewed-token": token("admin", 4) }, json: {
            tables: { sp_Role_Master: [ { ReturnVal: 1, ReturnType: "S", ReturnMessage: "Old user's Save completed" } ] }, outputParameters: {},
        } });
        started();
    });
    await page.goto("/UTCLSDM/menu/710301");
    await page.getByRole("textbox", { name: "Role name" }).fill("Old user draft");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await pending;
    await context.route("**/UTCLSDM/storage-fixture", route => route.fulfill({contentType: "text/html", body: "<p>Storage fixture</p>"}));
    const other = await context.newPage();
    await other.goto("/UTCLSDM/storage-fixture");
    await other.evaluate(value => localStorage.setItem("utclsdm.authentication.token", value), token("viewer", 5));
    await expect(page.getByRole("button", { name: "Change current branch" })).toHaveAttribute("title", "Branch 5");
    await finish();
    expect(await page.evaluate(() => localStorage.getItem("utclsdm.authentication.token"))).toBe(token("viewer", 5));
    await expect(page.getByRole("dialog")).toHaveCount(0);
});

for (const phase of [ "profile-save", "photo-upload" ] as const)
{
    test(`switching users during ${phase} cannot update the replacement profile`, async ({ context, page }) =>
    {
        await fixture(context, "admin", 4);
        await context.route("**/TESTAPI/api/Profile/Details", route => {
            const viewer = route.request().headers()["authorization"] === `Bearer ${token("viewer", 5)}`;
            return route.fulfill({json: {tables: {Profile_Details: [{Login_User_Name: viewer ? "viewer" : "admin",
                Login_Display_Name: viewer ? "viewer" : "admin", Login_Email: "test@example.org", Login_Mobile_No: "+15550001111", Login_Profile_Pic: ""}]}}});
        });
        let finish!: () => Promise<void>;
        let started!: () => void;
        const pending = new Promise<void>(resolve => { started = resolve; });
        let profileWrites = 0;
        await context.route("**/TESTAPI/api/Profile/Update", async route => {
            profileWrites++;
            finish = () => route.fulfill({json: {tables: {Profile_Update: [{ReturnVal: 1, ReturnMessage: "Old profile saved"}]}}});
            started();
        });
        if (phase === "photo-upload") await context.route("**/TESTAPI/api/File/Image/Upload", async route => {
            finish = () => route.fulfill({json: {tables: {File_Upload: [{
                File_GUID: "12345678-1234-1234-1234-123456789abc", Saved_File_Name: "portrait.png", File_Name: "portrait.png",
                File_Extension: "png", File_Content_Type: "image/png", File_Size: 200,
            }]}}});
            started();
        });
        await page.goto("/UTCLSDM/profile");
        await page.getByRole("textbox", {name: /Display Name/iu}).fill("Old user draft");
        if (phase === "photo-upload") await page.getByLabel("Choose profile picture").setInputFiles({
            name: "portrait.png", mimeType: "image/png", buffer: Buffer.from(
                "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScL7nQAAAABJRU5ErkJggg==", "base64"),
        });
        await page.getByRole("button", {name: "Update", exact: true }).click();
        await pending;
        await context.route("**/UTCLSDM/storage-fixture", route => route.fulfill({contentType: "text/html", body: "<p>Storage fixture</p>"}));
        const other = await context.newPage();
        await other.goto("/UTCLSDM/storage-fixture");
        await other.evaluate(value => localStorage.setItem("utclsdm.authentication.token", value), token("viewer", 5));
        await expect(page.getByRole("textbox", {name: /Display Name/iu})).toHaveValue("viewer");
        await finish();
        await expect(page.getByRole("textbox", {name: /Display Name/iu})).toHaveValue("viewer");
        await expect(page.getByRole("dialog")).toHaveCount(0);
        expect(profileWrites).toBe(phase === "profile-save" ? 1 : 0);
    });
}
