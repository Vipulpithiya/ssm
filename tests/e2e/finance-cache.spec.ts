import { expect, test } from "@playwright/test";
import { showBranchSwitcher } from "./branchSwitcher";

const token = (user: number, branch: number): string => `test.${Buffer.from(JSON.stringify({
    Session_Login_ID: user, Session_Branch_Code: branch, Session_Tenant_Code: 1, exp: 4102444800,
})).toString("base64url")}.signature`;

test("finance keeps API action order and reloads the same record for another branch and user", async ({ context, page }) =>
{
    await showBranchSwitcher(context);
    const reads: string[] = [];
    const writes: string[] = [];
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await context.addInitScript(value => {
        if (!localStorage.getItem("utclsdm.authentication.token")) localStorage.setItem("utclsdm.authentication.token", value);
    }, token(1, 4));
    // All API traffic stays in this fixture, including branch switching; no live data is changed.
    await context.route("**/TESTAPI/**", async route =>
    {
        const request = route.request();
        const path = new URL(request.url()).pathname;
        const bearer = request.headers()["authorization"]?.replace(/^Bearer /u, "") ?? token(1, 4);
        const identity = JSON.parse(Buffer.from(bearer.split(".")[1]!, "base64url").toString()) as { Session_Login_ID: number; Session_Branch_Code: number };
        const user = identity.Session_Login_ID;
        const branch = identity.Session_Branch_Code;
        const respond = (tables: Record<string, unknown>) => route.fulfill({ json: { tables, outputParameters: {} } });
        if (path.endsWith("/Login/Session/Initialize")) return respond({
            Login_Session_Details: [ { Login_Display_Name: `User ${user}`, Login_Branch_Code: branch, Login_Password_Changed_At: "2026-10-01" } ],
            Login_Branch_List: [ 4, 5 ].map(Branch_Code => ({ Branch_Code, Branch_Name: `Branch ${Branch_Code}`, Tenant_Code: 1, Tenant_Name: "Tenant" })),
        });
        if (path.endsWith("/Login/Branch/Menu")) return respond({
            Login_Branch_Menus: [ { Menu_Code: "010907", Menu_Name: "Bank", Menu_Is_Last_Level: true } ],
            Login_Branch_Menus_Actions: [
                { Menu_Code: "010907", Action_Code: "20", Action_Name: "Edit", Menu_Action_Route: "Masters/Finance/Bank?QString1=7" },
                { Menu_Code: "010907", Action_Code: "01", Action_Name: "New", Menu_Action_Route: "Masters/Finance/Bank?QString1=0" },
            ],
        });
        if (path.endsWith("/Login/Branch/Switch")) return route.fulfill({ json: {
            success: true, token: token(user, Number(request.postDataJSON().Branch_Code)),
            data: { tables: { Login_Branch_Switch: [ { ReturnVal: 1 } ] }, outputParameters: {} },
        } });
        if (path.endsWith("/Finance/Bank-Master/Details"))
        {
            expect(new URL(request.url()).searchParams.get("QString1")).toBe("7");
            reads.push(`${user}:${branch}`);
            return respond({ Bank_Master_Details: [ { SL_ID: 7, SL_Name: `User ${user} branch ${branch}`, SL_Is_Active: true, SL_Account_No: "123456", SL_IFSC_Code: "TEST0000001" } ] });
        }
        if (path.endsWith("/Finance/Bank-Master/Save")) writes.push(path);
        if (path.endsWith("/Login/Brand/Settings")) return respond({ Brand_Settings: [] });
        if (path.endsWith("/Profile/Recent-Menus/Update")) return respond({ Login_Menu_Recent_Update: [ { ReturnVal: 1 } ] });
        if (path.endsWith("/Home/Initialize") || path.endsWith("/Home/Activity")) return respond({});
        return route.fulfill({ status: 403, json: { error: "Endpoint not allowed in isolated regression." } });
    });

    await page.goto("/UTCLSDM/menu/010907");
    const name = page.getByRole("textbox", { name: "Bank Name", exact: true });
    await expect(name).toHaveValue("User 1 branch 4");
    await expect(page.locator(".common-toolbar__action")).toHaveText([ "Edit", "New" ]);
    await page.getByRole("button", { name: "Change current branch" }).click();
    await page.getByRole("menuitem", { name: /Branch 5/u }).click();
    await expect(page.getByRole("button", { name: "Change current branch" })).toHaveAttribute("title", "Branch 5");
    await page.getByRole("navigation", { name: "Application navigation" }).getByText("Bank", { exact: true }).click();
    await expect(name).toHaveValue("User 1 branch 5");

    await context.route("**/UTCLSDM/storage-fixture", route => route.fulfill({ contentType: "text/html", body: "<p>Storage fixture</p>" }));
    const other = await context.newPage();
    await other.goto("/UTCLSDM/storage-fixture");
    await other.evaluate(value => localStorage.setItem("utclsdm.authentication.token", value), token(2, 5));
    await expect(name).toHaveValue("User 2 branch 5");
    expect(reads).toEqual([ "1:4", "1:5", "2:5" ]);
    expect(writes).toEqual([]);
    expect(errors).toEqual([]);
});
