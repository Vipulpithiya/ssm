import { expect, test, type Page } from "@playwright/test";

const profile = {
    Login_User_Name: "tester", Login_Display_Name: "Test User", Login_Email: "test@example.org",
    Login_Mobile_No: "+15550001111", Login_Profile_Pic: "", Login_EMP_Code: "EMP001",
};

async function prepareAccount(page: Page): Promise<void>
{
    await page.addInitScript(() =>
    {
        localStorage.setItem("utclsdm.authentication.token", "account-test-token");
        sessionStorage.removeItem("utclsdm.authentication.first-login-password");
    });
    await page.route("**/TESTAPI/api/Login/Session/Initialize", async (route) => route.fulfill({ json: {
        outputParameters: {}, tables: {
            Login_Session_Details: [ { Login_Display_Name: "Test User", Login_Branch_Code: 1, Login_EMP_Code: "EMP001", Login_Password_Changed_At: "2026-09-10T10:00:00Z" } ],
            Login_Branch_List: [ { Branch_Code: 1, Branch_Name: "Main", Tenant_Code: 2, Tenant_Name: "Tenant" } ],
        },
    } }));
    await page.route("**/TESTAPI/api/Login/Branch/Menu", async (route) => route.fulfill({ json: {
        outputParameters: {}, tables: {
            Login_Branch_Menus: [
                { Menu_Code: "01", Menu_Name: "Masters", Menu_Parent_Code: null, Menu_Is_Last_Level: false, Menu_Sort_Order: "1" },
                { Menu_Code: "010101", Menu_Name: "UOM", Menu_Parent_Code: "01", Menu_Is_Last_Level: true, Menu_Sort_Order: "1" },
                { Menu_Code: "010111", Menu_Name: "Brand", Menu_Parent_Code: "01", Menu_Is_Last_Level: true, Menu_Sort_Order: "2" },
            ],
            Login_Branch_Menus_Actions: [
                { Menu_Code: "010101", Action_Code: "01", Action_Name: "View", Menu_Action_Route: "DataGrid?QString=010101-04" },
                { Menu_Code: "010111", Action_Code: "01", Action_Name: "View", Menu_Action_Route: "DataGrid?QString=010111-04" },
            ],
        },
    } }));
    await page.route("**/TESTAPI/api/Login/Brand/Settings", async (route) => route.fulfill({ json: { tables: { Brand_Settings: [ { Brand_Powered_By_Text: "CITL" } ] }, outputParameters: {} } }));
    await page.route("**/TESTAPI/api/Home/Initialize", async (route) => route.fulfill({ json: { tables: { Home_Page_User: [ { Login_Display_Name: "Test User" } ], Home_Page_Favorite_Menus: [] }, outputParameters: {} } }));
    await page.route("**/TESTAPI/api/Home/Activity", async (route) => route.fulfill({ json: { tables: { Home_Previous_Login: [], Home_Recent_Menus: [] }, outputParameters: {} } }));
}

/** Save/Update, then Reset, then the Unsaved changes badge, on one line. */
async function expectStandardFooter(page: Page, name: string): Promise<void>
{
    const footer = page.locator(".form-footer");
    const badge = footer.getByRole("status");
    await expect(footer.getByRole("button")).toHaveText([ "Update", "Reset" ]);
    await expect(badge).toHaveText("Unsaved changes");
    for (const [ width, height ] of [ [ 390, 844 ], [ 1280, 720 ] ] as const)
    {
        await page.setViewportSize({ width, height });
        await footer.scrollIntoViewIfNeeded();
        const update = (await footer.getByRole("button", { name: "Update", exact: true }).boundingBox())!;
        const reset = (await footer.getByRole("button", { name: "Reset", exact: true }).boundingBox())!;
        const status = (await badge.boundingBox())!;
        expect(update.x + update.width).toBeLessThan(reset.x);
        expect(reset.x + reset.width).toBeLessThan(status.x);
        expect(status.y + status.height / 2).toBeCloseTo(update.y + update.height / 2, 0);
        if (process.env.PROFILE_PREVIEW === "1") await page.screenshot({ path: `test-results/${name}-footer-${width}.png` });
    }
}

test("Profile loads existing values, keeps the API picture, rejects failed business saves and refreshes on success", async ({ page }) =>
{
    await prepareAccount(page);
    let saved = { ...profile };
    let saveCalls = 0;
    await page.route("**/TESTAPI/api/Profile/Details", async (route) => route.fulfill({ json: { tables: { Profile_Details: [ saved ] }, outputParameters: {} } }));
    await page.route("**/TESTAPI/api/Profile/Update", async (route) =>
    {
        saveCalls += 1;
        const posted = route.request().postDataJSON();
        expect(posted).toMatchObject({ Login_User_Name: "tester", File_ID: "00000000-0000-0000-0000-000000000000", Login_Display_Name: "Updated User" });
        if (saveCalls === 1)
        {
            await route.fulfill({ json: { tables: { Profile_Update: [ { ReturnVal: 0, ReturnType: "E", ReturnMessage: "Email already exists.|test@example.org" } ] } } });
            return;
        }
        saved = posted;
        await route.fulfill({ json: { tables: { Profile_Update: [ { ReturnVal: 1, ReturnType: "S", ReturnMessage: "Profile updated by API.|USR001" } ] } } });
    });
    await page.goto("/UTCLSDM/profile");
    await expect(page.getByRole("heading", { name: "Profile Details" })).toBeVisible();
    const name = page.getByRole("textbox", { name: /Display Name/iu });
    await expect(name).toHaveValue("Test User");
    await name.fill("Updated User");
    await page.getByRole("button", { name: "Update", exact: true }).click();
    const failure = page.getByRole("dialog", { name: "Email already exists.", exact: true });
    await expect(failure).toBeVisible();
    await expect(failure.locator("strong.operation-dialog__value")).toHaveText("test@example.org");
    await expect(failure.locator("strong.operation-dialog__value")).toHaveCSS("font-weight", "700");
    await expect(page.locator(".account-page--profile").getByText("Email already exists.")).toHaveCount(0);
    await failure.getByRole("button", { name: "OK" }).click();
    await expect(name).toHaveValue("Updated User");
    await page.getByRole("button", { name: "Update", exact: true }).click();
    const success = page.getByRole("dialog", { name: "Profile updated by API.", exact: true });
    await expect(success).toBeVisible();
    await expect(success.locator("strong.operation-dialog__value")).toHaveText("USR001");
    await success.getByRole("button", { name: "OK" }).click();
    expect(saveCalls).toBe(2);
    await expect(page.getByRole("textbox", { name: /Display Name/iu })).toHaveValue("Updated User");
});

test("Profile image upload sends file metadata then saves the Profile", async ({ page }) =>
{
    await prepareAccount(page);
    let saved = { ...profile };
    let lastPayload: Record<string, unknown> | null = null;
    let uploadCount = 0;
    const fileId = "12345678-1234-1234-1234-123456789abc";
    await page.route("**/TESTAPI/api/Profile/Details", async (route) => route.fulfill({
        json: { tables: { Profile_Details: [ saved ] }, outputParameters: {} },
    }));
    await page.route("**/TESTAPI/api/Profile/Update", async (route) =>
    {
        lastPayload = route.request().postDataJSON() as Record<string, unknown>;
        saved = { ...saved, ...lastPayload };
        await route.fulfill({ json: { tables: { Profile_Update: [ { ReturnVal: 1, ReturnMessage: "Photo saved." } ] } } });
    });
    await page.route("**/TESTAPI/api/File/Image/Upload", async (route) => {
        uploadCount++;
        expect(route.request().method()).toBe("POST");
        expect(route.request().headers()["authorization"]).toBe("Bearer account-test-token");
        expect(route.request().headers()["content-type"]).toContain("multipart/form-data");
        await route.fulfill({ json: { tables: { File_Upload: [ {
            File_GUID: fileId, Saved_File_Name: `${fileId}.png`, File_Name: "portrait.png",
            File_Extension: "png", File_Content_Type: "image/png", File_Size: 200,
        } ] } } });
    });
    await page.route("**/TESTAPI/api/File/View/**", async (route) => {
        await route.fulfill({ status: 200, contentType: "image/png", body: Buffer.from(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScL7nQAAAABJRU5ErkJggg==", "base64") });
    });

    await page.goto("/UTCLSDM/profile");
    await expect(page.getByRole("button", { name: "Upload photo" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Use image URL" })).toHaveCount(0);
    await expect(page.getByText(/Max 2 MB|up to 2 MB/u)).toHaveCount(0);
    const pictureCard = page.getByRole("region", { name: "Profile Picture" });
    await expect(pictureCard.locator("button")).toHaveText([ "Upload photo" ]);
    await expect(page.getByRole("button", { name: "Update", exact: true })).toBeDisabled();
    const fileInput = page.getByLabel("Choose profile picture");

    await fileInput.setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("not an image") });
    await expect(page.getByRole("alert").getByText("Choose a PNG, JPEG or WebP image.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Update", exact: true })).toBeDisabled();

    const pngUrl = await page.evaluate(() =>
    {
        const canvas = document.createElement("canvas");
        canvas.width = 128;
        canvas.height = 128;
        const context = canvas.getContext("2d")!;
        context.fillStyle = "#2f6dca";
        context.fillRect(0, 0, 128, 128);
        context.fillStyle = "#ffcb6b";
        context.beginPath();
        context.arc(64, 64, 30, 0, 2 * Math.PI);
        context.fill();
        return canvas.toDataURL("image/png");
    });
    await fileInput.setInputFiles({
        name: "portrait.png",
        mimeType: "image/png",
        buffer: Buffer.from(pngUrl.split(",")[1]!, "base64"),
    });
    await expect(page.getByRole("img", { name: "Profile preview" })).toHaveAttribute("src", /^blob:/u);
    await expectStandardFooter(page, "profile");
    await expect(page.getByRole("button", { name: "Update", exact: true })).toBeEnabled();
    await page.getByRole("button", { name: "Update", exact: true }).click();
    const success = page.getByRole("dialog", { name: "Photo saved.", exact: true });
    await expect(success).toBeVisible();
    await success.getByRole("button", { name: "OK" }).click();
    // An uploaded GUID-backed filename, not a base64 thumbnail, is stored by Profile/Update.
    expect(lastPayload).not.toBeNull();
    expect(uploadCount).toBe(1);
    expect(lastPayload).toMatchObject({ File_ID: fileId, File_Path: `${fileId}.png`,
        File_Extension: "png", File_Content_Type: "image/png" });
    expect(lastPayload).not.toHaveProperty("Login_Profile_Pic");
    await expect(page.getByRole("img", { name: "Profile preview" })).toBeVisible();

    if (process.env.PROFILE_PREVIEW === "1") await page.screenshot({ path: "test-results/profile-preview.png" });
    await pictureCard.getByRole("button", { name: "View photo" }).click();
    const viewer = page.locator(".ant-image-preview");
    await expect(viewer.getByRole("img", { name: "Profile preview" })).toBeVisible();
    await expect(viewer).toHaveCSS("border-radius", "0px");
    await page.keyboard.press("Escape");
    await expect(viewer).toBeHidden();

    await page.getByRole("button", { name: "Remove photo" }).click();
    await expect(page.getByRole("img", { name: "Profile preview" })).toHaveCount(0);
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(page.getByRole("img", { name: "Profile preview" })).toBeVisible();
});

test("Favorite Menus saves ordered authorized codes and shows the server's response", async ({ page }) =>
{
    await prepareAccount(page);
    let favoriteCodes = [ { Login_Favorite_Menu_Code: "010101", Login_Favorite_Sort_Order: 1, Menu_Name: "UOM" } ];
    let submitted: unknown = null;
    await page.route("**/TESTAPI/api/Profile/Favorite-Menus", async (route) => route.fulfill({ json: { tables: { Favorite_Menus: favoriteCodes }, outputParameters: {} } }));
    await page.route("**/TESTAPI/api/Profile/Favorite-Menus/Update", async (route) =>
    {
        submitted = route.request().postDataJSON();
        favoriteCodes = (submitted as { Login_Favorite_Menu: typeof favoriteCodes }).Login_Favorite_Menu;
        await route.fulfill({ json: { tables: { Login_Menu_Favorite_Update: [ { ReturnVal: 1, ReturnMessage: "Favorites saved by API.|010111" } ] } } });
    });
    await page.goto("/UTCLSDM/favorite-menus");
    await expect(page.getByRole("heading", { name: "Favorite Menus" })).toBeVisible();
    await page.getByRole("checkbox", { name: "Brand" }).check();
    await page.getByRole("button", { name: "Move Brand up" }).click();
    await expectStandardFooter(page, "favorites");
    await page.getByRole("button", { name: "Update", exact: true }).click();
    const success = page.getByRole("dialog", { name: "Favorites saved by API.", exact: true });
    await expect(success).toBeVisible();
    await expect(success.locator("strong.operation-dialog__value")).toHaveText("010111");
    await success.getByRole("button", { name: "OK" }).click();
    expect(submitted).toEqual({ Login_Favorite_Menu: [
        { Login_Favorite_Menu_Code: "010111", Login_Favorite_Sort_Order: 1 },
        { Login_Favorite_Menu_Code: "010101", Login_Favorite_Sort_Order: 2 },
    ] });
});

for (const savedCount of [ 4, 6 ])
{
    test(`Favorite Menus enforces the maximum of five with ${savedCount} saved`, async ({ page }) =>
    {
        await prepareAccount(page);
        const codes = [ 1, 2, 3, 4, 5, 6, 7 ].map((number) => `01010${number}`);
        await page.route("**/TESTAPI/api/Login/Branch/Menu", async (route) => route.fulfill({ json: { outputParameters: {}, tables: {
            Login_Branch_Menus: [
                { Menu_Code: "01", Menu_Name: "Masters", Menu_Parent_Code: null, Menu_Is_Last_Level: false, Menu_Sort_Order: "1" },
                ...codes.map((code, index) => ({ Menu_Code: code, Menu_Name: `Screen ${index + 1}`, Menu_Parent_Code: "01", Menu_Is_Last_Level: true, Menu_Sort_Order: `${index + 1}` })),
            ],
            Login_Branch_Menus_Actions: codes.map((code) => ({ Menu_Code: code, Action_Code: "01", Action_Name: "View", Menu_Action_Route: `DataGrid?QString=${code}-04` })),
        } } }));
        await page.route("**/TESTAPI/api/Profile/Favorite-Menus", async (route) => route.fulfill({ json: { outputParameters: {}, tables: {
            Favorite_Menus: codes.slice(0, savedCount).map((code, index) => ({ Login_Favorite_Menu_Code: code, Login_Favorite_Sort_Order: index + 1 })),
        } } }));
        await page.goto("/UTCLSDM/favorite-menus");
        await expect(page.getByText(`${savedCount}/5`, { exact: true })).toBeVisible();
        const update = page.getByRole("button", { name: "Update", exact: true });
        if (savedCount === 4)
        {
            await expect(page.getByText("Limit reached", { exact: true })).toHaveCount(0);
            await page.getByRole("checkbox", { name: "Screen 5" }).check();
        }
        else
        {
            await page.getByRole("button", { name: "Move Screen 1 down" }).click();
            await expect(update).toBeDisabled();
            await expect(page.getByText("Only 5 favorites are allowed. Remove 1 to save your changes.")).toBeVisible();
            await page.getByRole("button", { name: "Remove Screen 6" }).click();
        }
        await expect(page.getByText("5/5", { exact: true })).toBeVisible();
        await expect(page.getByText("Limit reached", { exact: true })).toBeVisible();
        await expect(page.getByText(/^Maximum limit reached/u)).toBeVisible();
        await expect(update).toBeEnabled();
        await expect(page.getByRole("checkbox", { name: "Screen 7" })).toBeDisabled();
        await expect(page.getByRole("checkbox", { name: "Screen 1" })).toBeEnabled();
        await page.screenshot({ path: test.info().outputPath("limit.png") });
        await page.getByRole("checkbox", { name: "Screen 1" }).uncheck();
        await expect(page.getByRole("checkbox", { name: "Screen 7" })).toBeEnabled();
    });
}

test("Login Activity shows read-only API history and filters without writes", async ({ page }) =>
{
    await prepareAccount(page);
    await page.route("**/TESTAPI/api/Profile/Login-Activity", async (route) => route.fulfill({ json: { tables: { Login_Activity: [
        { Login_At: "2026-10-09T10:00:00+05:30", Login_IP: "203.0.113.10", Login_Device: "Chrome on Windows", Login_Location: "Office", Login_Accuracy: 5 },
        { Login_At: "2026-10-08T11:00:00+05:30", Login_IP: "203.0.113.11", Login_Device: "Safari", Login_Location: "Home" },
    ] }, outputParameters: {} } }));
    await page.goto("/UTCLSDM/login-activity");
    await expect(page.getByRole("heading", { name: "Login Activity" })).toBeVisible();
    await expect(page.getByText("203.0.113.10")).toBeVisible();
    await page.getByRole("textbox", { name: "Filter by IP, device or location" }).fill("Safari");
    await expect(page.getByText("203.0.113.11")).toBeVisible();
    await expect(page.getByText("203.0.113.10")).toHaveCount(0);
});

test("Icon reference displays supported database names and SVG previews", async ({ page }) =>
{
    await prepareAccount(page);
    await page.goto("/UTCLSDM/icon-reference");
    await expect(page.getByRole("heading", { name: "Database icon reference" })).toBeVisible();
    await expect(page.getByText("42 of 42 supported icons")).toBeVisible();
    await page.getByRole("searchbox", { name: "Search supported icons" }).fill("SaveIcon");
    await expect(page.getByText("1 of 42 supported icons")).toBeVisible();
    await expect(page.getByRole("button", { name: "SaveIcon Copy name" }).locator("svg")).toBeVisible();
});
