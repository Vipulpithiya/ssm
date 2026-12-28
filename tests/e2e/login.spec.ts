import { expect, test, type Page } from "@playwright/test";

const brandResponse = {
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

const pageResponse = {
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

async function prepareAnonymousLogin(page: Page): Promise<void>
{
    await page.addInitScript(() =>
    {
        localStorage.removeItem("utclsdm.authentication.token");
    });
    await page.route("**/TESTAPI/api/Login/Brand/Settings", async (route) => route.fulfill({ json: brandResponse }));
    await page.route("**/TESTAPI/api/Login/Page/Settings", async (route) => route.fulfill({ json: pageResponse }));
}

test("Login shows a startup spinner, then loads branding in place", async ({ page }) =>
{
    const entryGate = Promise.withResolvers<void>();
    const entryStarted = Promise.withResolvers<void>();
    const moduleGate = Promise.withResolvers<void>();
    const moduleStarted = Promise.withResolvers<void>();
    const settingsGate = Promise.withResolvers<void>();
    const brandGate = Promise.withResolvers<void>();
    const bootstrap = page.locator("#app-bootstrap");
    const bootstrapSpinner = bootstrap.locator('[aria-busy="true"]');
    const fullscreenSpinner = page.locator('[data-platform-loading="fullscreen"] [aria-busy="true"]');
    const brandingProgress = page.getByText("Loading branding…", { exact: true });
    const heading = page.getByRole("heading", { name: "Welcome back", exact: true });
    await prepareAnonymousLogin(page);
    await page.route("**/assets/index-*.js", async (route) =>
    {
        entryStarted.resolve();
        await entryGate.promise;
        await route.continue();
    });
    await page.route("**/assets/LoginPage-*.js", async (route) =>
    {
        moduleStarted.resolve();
        await moduleGate.promise;
        await route.continue();
    });
    await page.route("**/TESTAPI/api/Login/Page/Settings", async (route) =>
    {
        await settingsGate.promise;
        await route.fulfill({ json: pageResponse });
    });
    await page.route("**/TESTAPI/api/Login/Brand/Settings", async (route) =>
    {
        await brandGate.promise;
        await route.fulfill({ json: brandResponse });
    });

    try
    {
        await page.goto("/UTCLSDM/login", { waitUntil: "commit" });
        await entryStarted.promise;
        await expect(bootstrapSpinner).toBeVisible();
        await expect(bootstrapSpinner).toHaveText("Loading…");
        await expect(bootstrapSpinner).toHaveCSS("position", "fixed");
        await expect(bootstrapSpinner).toHaveCSS("opacity", "1");
        entryGate.resolve();

        await moduleStarted.promise;
        await expect(bootstrapSpinner).toBeVisible();
        await expect(page.locator(".app-startup__card")).toHaveCount(0);
        await expect(fullscreenSpinner).toHaveCount(0);
        await expect(brandingProgress).toHaveCount(0);

        const requests = Promise.all([
            page.waitForRequest("**/TESTAPI/api/Login/Page/Settings"),
            page.waitForRequest("**/TESTAPI/api/Login/Brand/Settings"),
        ]);
        moduleGate.resolve();
        await requests;
        await expect(heading).toBeVisible();
        await expect(bootstrap).toHaveCount(0);
        await expect(brandingProgress).toBeVisible();
        await expect(fullscreenSpinner).toHaveCount(0);
        const signIn = page.getByRole("button", { name: "Sign in" });
        await signIn.click({ trial: true });
        const password = page.getByLabel("Password", { exact: true });
        await password.fill("test-password");

        const settings = page.waitForResponse("**/TESTAPI/api/Login/Page/Settings");
        settingsGate.resolve();
        await settings;
        await expect(brandingProgress).toBeVisible();
        await expect(fullscreenSpinner).toHaveCount(0);

        brandGate.resolve();
        await expect(brandingProgress).toHaveCount(0);
        await expect(page.getByText("Cradle Information Technologies Private Limited")).toBeVisible();
        await expect(page.getByText("Welcome to UTCLSDM", { exact: true })).toHaveCount(0);
        await expect(password).toHaveValue("test-password");
        await expect(fullscreenSpinner).toHaveCount(0);
    }
    finally
    {
        entryGate.resolve();
        moduleGate.resolve();
        settingsGate.resolve();
        brandGate.resolve();
    }
});

test("failed Login branding clears progress and leaves Sign in available", async ({ page }) =>
{
    await prepareAnonymousLogin(page);
    const brandGate = Promise.withResolvers<void>();
    await page.route("**/TESTAPI/api/Login/Brand/Settings", async (route) =>
    {
        await brandGate.promise;
        await route.fulfill({ status: 502, json: { message: "Upstream failure" } });
    });

    const progress = page.getByText("Loading branding…", { exact: true });
    try
    {
        await page.goto("/UTCLSDM/login");
        await expect(progress).toBeVisible();
        brandGate.resolve();
        await expect(progress).toHaveCount(0);
        await expect(page.getByText("Login branding could not be loaded. You can still sign in.")).toBeVisible();
        await page.getByRole("button", { name: "Sign in", exact: true }).click({ trial: true });
    }
    finally { brandGate.resolve(); }
});

test("anonymous Login is immediately interactive, validates locally and has no page scroll", async ({ page }) =>
{
    await page.setViewportSize({ width: 1440, height: 900 });
    await prepareAnonymousLogin(page);
    let authenticationRequests = 0;
    await page.route("**/TESTAPI/api/Login/Authentication", async (route) =>
    {
        authenticationRequests += 1;
        await route.abort();
    });

    await page.goto("/UTCLSDM/login");
    await expect(page.getByRole("heading", { name: "Welcome back", exact: true })).toBeVisible();
    await expect(page.getByText("Cradle Information Technologies Private Limited")).toBeVisible();

    const form = page.getByRole("form", { name: "Sign in" });
    const overview = page.getByRole("complementary", { name: "UTCLSDM overview" });
    await expect(overview.locator("svg").first()).toBeVisible();
    expect((await overview.boundingBox())?.width).toBeCloseTo(1008);
    expect((await form.boundingBox())?.width).toBeCloseTo(384);
    await expect(form).toHaveCSS("font-family", /Outfit Variable/u);
    const fieldSizes = await form.locator("input:not([type=checkbox])").evaluateAll((fields) => fields.map((field) =>
        (field.closest(".ant-input-affix-wrapper") ?? field).getBoundingClientRect().height));
    expect(fieldSizes).toHaveLength(2);
    expect(Math.abs(fieldSizes[0] - fieldSizes[1])).toBeLessThan(2);
    const fieldGap = await form.evaluate((node) =>
    {
        const user = node.querySelector("#login-user")!;
        return node.querySelector('label[for="login-password"]')!.getBoundingClientRect().top
            - (user.closest(".ant-input-affix-wrapper") ?? user).getBoundingClientRect().bottom;
    });
    expect(fieldGap).toBeCloseTo(24);
    const signIn = page.getByRole("button", { name: "Sign in" });
    await expect(signIn).toHaveCSS("background-color", "rgb(255, 107, 42)");
    await expect(signIn).toHaveCSS("color", "rgb(255, 255, 255)");
    await signIn.hover();
    await expect(signIn).toHaveCSS("background-color", "rgb(255, 139, 82)");
    await expect(signIn).toHaveCSS("color", "rgb(255, 255, 255)");

    const geometry = await page.evaluate(() => ({
        clientHeight: document.documentElement.clientHeight,
        clientWidth: document.documentElement.clientWidth,
        scrollHeight: document.documentElement.scrollHeight,
        scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(geometry.scrollHeight).toBe(geometry.clientHeight);
    expect(geometry.scrollWidth).toBe(geometry.clientWidth);

    await signIn.click();
    await expect(page.getByRole("alert").first()).toBeVisible();
    expect(authenticationRequests).toBe(0);
});

test("router accepts lowercase UTCLSDM base path casing", async ({ page }) =>
{
    await prepareAnonymousLogin(page);
    await page.goto("/UTCLSDM/login");
    await page.evaluate(() =>
    {
        window.history.pushState(null, "", "/utclsdm/login");
        window.dispatchEvent(new PopStateEvent("popstate"));
    });

    await expect(page.getByRole("heading", { name: "Welcome back", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
});

test("theme choice persists across reload", async ({ page }) =>
{
    await prepareAnonymousLogin(page);
    await page.goto("/UTCLSDM/login");
    await page.getByRole("button", { name: "Switch to dark theme" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const signIn = page.getByRole("button", { name: "Sign in" });
    await expect(signIn).toHaveCSS("background-color", "rgb(220, 94, 39)");
    await expect(signIn).toHaveCSS("color", "rgb(255, 255, 255)");
    await signIn.hover();
    await expect(signIn).toHaveCSS("background-color", "rgb(232, 127, 76)");
    await expect(signIn).toHaveCSS("color", "rgb(255, 255, 255)");
    await page.reload();
    await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
});

test("public Login branding is reused from session cache on reload", async ({ page }) =>
{
    const brandingText = "Branch access information from Login settings";
    await page.addInitScript(() =>
    {
        localStorage.removeItem("utclsdm.authentication.token");
    });
    let brandRequests = 0;
    let pageSettingsRequests = 0;
    const scripts: string[] = [];
    page.on("request", (request) =>
    {
        if (request.resourceType() === "script") scripts.push(new URL(request.url()).pathname);
    });
    await page.route("**/TESTAPI/api/Login/Brand/Settings", async (route) =>
    {
        brandRequests += 1;
        await route.fulfill({ json: {
            ...brandResponse,
            tables: { Brand_Settings: [ { ...brandResponse.tables.Brand_Settings[0], Brand_Promotional_Text: brandingText } ] },
        } });
    });
    await page.route("**/TESTAPI/api/Login/Page/Settings", async (route) =>
    {
        pageSettingsRequests += 1;
        await route.fulfill({ json: pageResponse });
    });

    const branding = page.getByText(brandingText, { exact: true });
    await page.goto("/UTCLSDM/login");
    await expect(branding).toBeVisible();
    expect(brandRequests).toBe(1);
    expect(pageSettingsRequests).toBe(1);
    expect(scripts.some((path) => /\/AuthenticationService-/u.test(path))).toBe(true);
    expect(scripts.some((path) => /\/RoutedApplication-/u.test(path))).toBe(false);

    scripts.length = 0;
    await page.reload();
    await expect(branding).toBeVisible();
    expect(brandRequests).toBe(1);
    expect(pageSettingsRequests).toBe(1);
    expect(scripts.some((path) => /\/(?:AuthenticationService|RoutedApplication)-/u.test(path))).toBe(false);
});

test("protected deep link redirects anonymous users to Login", async ({ page }) =>
{
    await prepareAnonymousLogin(page);
    await page.goto("/UTCLSDM/menu/010101");
    await expect(page).toHaveURL(/\/login$/u);
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
});

test("production Login makes no Google Fonts requests", async ({ page }) =>
{
    await prepareAnonymousLogin(page);
    const externalFontRequests: string[] = [];
    page.on("request", (request): void =>
    {
        if (/fonts\.(?:googleapis|gstatic)\.com/iu.test(request.url()))
        {
            externalFontRequests.push(request.url());
        }
    });

    await page.goto("/UTCLSDM/login");
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
    expect(externalFontRequests).toEqual([]);
});

test("Login defers authenticated styles and loads styled feedback only when needed", async ({ page }) =>
{
    await page.route("**/TESTAPI/**", route => route.fulfill({status: 403, json: {message: "Unexpected test request"}}));
    await prepareAnonymousLogin(page);
    await page.route("https://api.ipify.org/**", route => route.fulfill({json: {ip: "203.0.113.10"}}));
    await page.route("https://api64.ipify.org/**", route => route.fulfill({json: {ip: "203.0.113.10"}}));
    let loginAttempts = 0;
    const firstReply = Promise.withResolvers<void>();
    await page.route("**/TESTAPI/api/Login/Authentication", async (route) =>
    {
        expect(route.request().postDataJSON()).toMatchObject({ Login_User: "fixture-user", Login_Password: "FixturePassword123!" });
        loginAttempts += 1;
        if (loginAttempts === 1)
        {
            await firstReply.promise;
            await route.fulfill({ headers: { "x-renewed-token": "failed-attempt-token" }, json: {
                tables: {}, outputParameters: { ResultVal: 0, ResultMessage: "Password is incorrect." },
            } });
            return;
        }
        await route.fulfill({ status: 503, json: {
            success: false, message: "SQL procedure Login failed.",
        } });
    });
    const assets: string[] = [];
    page.on("request", request =>
    {
        if (["script", "stylesheet"].includes(request.resourceType())) assets.push(new URL(request.url()).pathname);
    });
    await page.goto("/UTCLSDM/login");
    await expect(page.getByRole("button", {name: "Sign in"})).toBeVisible();
    expect(assets.some(path => /(?:AuthenticatedRouteLayout|MenuActionRouteHost|LoginMessage)-/u.test(path))).toBe(false);
    await page.getByRole("textbox", {name: "User name, email, or mobile number"}).fill("fixture-user");
    await page.getByLabel("Password", {exact: true}).fill("FixturePassword123!");
    const signIn = page.getByRole("button", {name: "Sign in"});
    const fullscreenSpinner = page.locator('[data-platform-loading="fullscreen"] [aria-busy="true"]');
    try
    {
        await signIn.click();
        await expect(fullscreenSpinner).toBeVisible();
        await expect(page.getByRole("form", { name: "Sign in" })).toBeVisible();
    }
    finally { firstReply.resolve(); }
    const feedback = page.locator(".ant-message-notice");
    await expect(feedback).toHaveText("Invalid login.");
    await expect(fullscreenSpinner).toHaveCount(0);
    await expect(signIn).toBeEnabled();
    await expect(feedback).toHaveCount(1);
    await expect(feedback.locator(".ant-message-error .anticon-close-circle")).toBeVisible();
    await expect(page.locator(".ant-notification-notice")).toHaveCount(0);
    await page.waitForFunction(() =>
    {
        const notice = document.querySelector(".ant-message-notice-wrapper");
        return notice !== null && notice.getBoundingClientRect().top >= 0;
    });
    const placement = await feedback.locator(".ant-message-notice-wrapper").evaluate((notice) =>
    {
        const box = notice.getBoundingClientRect();
        return { centerError: Math.abs(box.left + box.width / 2 - innerWidth / 2), top: box.top };
    });
    expect(placement.centerError).toBeLessThan(1);
    expect(placement.top).toBeLessThan(48);
    expect(assets.some(path => /LoginMessage-/u.test(path))).toBe(true);
    expect(assets.some(path => /(?:AuthenticatedRouteLayout|MenuActionRouteHost)-/u.test(path))).toBe(false);
    expect(await page.evaluate(() => localStorage.getItem("utclsdm.authentication.token"))).toBeNull();
    await expect(feedback).toHaveCount(0, { timeout: 5000 });

    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(feedback).toContainText("Sign in could not be completed. Please try again or contact support.");
    await expect(feedback).toHaveCount(1);
    await expect(page.getByText("SQL procedure Login failed.")).toHaveCount(0);
});

test("Login uses the configured image at the top left on desktop and mobile", async ({ page }) =>
{
    const leftImage = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WDY2v8AAAAASUVORK5CYII=";
    await prepareAnonymousLogin(page);
    await page.route("**/TESTAPI/api/Login/Page/Settings", (route) => route.fulfill({ json: {
        ...pageResponse,
        tables: { Login_Page_Settings: [ { ...pageResponse.tables.Login_Page_Settings[0], Login_Page_Left_Image: leftImage } ] },
    } }));
    await page.setViewportSize({ height: 900, width: 1440 });
    await page.goto("/UTCLSDM/login");

    const logo = page.getByRole("banner").getByRole("img", { name: "UTCLSDM" });
    await expect(logo).toHaveAttribute("src", `data:image/png;base64,${leftImage}`);
    expect(await logo.boundingBox()).toMatchObject({ x: 24, y: 24, width: 240 });

    await page.setViewportSize({ height: 844, width: 390 });
    const compactArtwork = page.getByRole("main").locator("header svg");
    await expect(page.getByRole("complementary", { name: "UTCLSDM overview", includeHidden: true })).toBeHidden();
    expect((await page.getByRole("form", { name: "Sign in" }).boundingBox())?.width).toBeCloseTo(342);
    await expect(page.getByRole("contentinfo", { name: "Application information" })).toContainText("Cradle Information Technologies Private Limited");
    for (const viewport of [ { height: 844, width: 390 }, { height: 667, width: 375 } ])
    {
        await page.setViewportSize(viewport);
        expect(await logo.boundingBox()).toMatchObject({ x: 24, y: 24, width: 150 });
        await expect(page.getByRole("button", { name: "Sign in" })).toBeInViewport({ ratio: 1 });
        await expect(compactArtwork).toBeInViewport({ ratio: 1 });
        expect(await page.evaluate(() => ({
            height: document.documentElement.scrollHeight,
            width: document.documentElement.scrollWidth,
        }))).toEqual(viewport);
    }
});

test("login does not wait indefinitely for unresponsive geolocation", async ({ page }) =>
{
    await prepareAnonymousLogin(page);
    await page.addInitScript(() =>
    {
        Object.defineProperty(navigator, "geolocation", {
            configurable: true,
            value: { getCurrentPosition: (): void => undefined },
        });
    });
    await page.route("https://api.ipify.org/**", async (route) => route.fulfill({ json: { ip: "203.0.113.10" } }));
    await page.route("https://api64.ipify.org/**", async (route) => route.fulfill({ json: { ip: "203.0.113.10" } }));
    let receivedLogin = false;
    await page.route("**/TESTAPI/api/Login/Authentication", async (route) =>
    {
        receivedLogin = true;
        expect(route.request().postDataJSON()).toMatchObject({
            Login_Accuracy: 0,
            Login_IP: "203.0.113.10",
            Login_Latitude: 0,
            Login_Longitude: 0,
        });
        expect(route.request().postDataJSON()).not.toHaveProperty("Login_Location");
        await route.fulfill({ status: 401, json: { success: false, message: "Invalid credentials" } });
    });

    await page.goto("/UTCLSDM/login");
    await page.getByRole("textbox", { name: "User name, email, or mobile number" }).fill("test-user");
    await page.getByLabel("Password", { exact: true }).fill("password123");
    const started = Date.now();
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect.poll(() => receivedLogin, { timeout: 4_000 }).toBe(true);
    expect(Date.now() - started).toBeLessThan(4_000);
    await expect(page.getByRole("alert")).toContainText("Invalid login.");
});

test("Login shows the release, links to Forgot Password and keeps the remembered user after a failed sign-in", async ({ page }) =>
{
    await page.route("**/TESTAPI/**", route => route.fulfill({ status: 403, json: { message: "Unexpected test request" } }));
    await page.route("https://api*.ipify.org/**", route => route.fulfill({ json: { ip: "203.0.113.10" } }));
    await prepareAnonymousLogin(page);
    await page.addInitScript(() => localStorage.setItem("utclsdm.login.remembered-user", "fixture-user"));
    let loginRequests = 0;
    await page.route("**/TESTAPI/api/Login/Authentication", async (route) =>
    {
        loginRequests += 1;
        await route.fulfill({ json: { tables: {}, outputParameters: { ResultVal: 0, ResultMessage: "Password is incorrect." } } });
    });
    await page.goto("/UTCLSDM/login");

    await expect(page.getByText("Use your user name, email address, or mobile number to continue.", { exact: true })).toBeVisible();
    await expect(page.getByRole("contentinfo", { name: "Application information" })).toContainText("Version 1.0.0 · Build 20261228063456");
    await expect(page.getByRole("textbox", { name: "User name, email, or mobile number" })).toHaveValue("fixture-user");
    const remember = page.getByRole("checkbox", { name: "Remember me on this device" });
    await expect(remember).toBeChecked();
    await page.getByRole("button", { name: "Forgot password?" }).click();
    await expect(page).toHaveURL(/\/ForgotPassword$/u);
    await page.goBack();
    await expect(page.getByRole("heading", { name: "Welcome back", exact: true })).toBeVisible();
    expect(loginRequests).toBe(0);

    // A failed sign-in must leave the remembered user unchanged.
    await remember.uncheck();
    await page.getByLabel("Password", { exact: true }).fill("FixturePassword123!");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByText("Invalid login.")).toBeVisible();
    expect(loginRequests).toBe(1);
    expect(await page.evaluate(() => localStorage.getItem("utclsdm.login.remembered-user"))).toBe("fixture-user");
    expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toContain("FixturePassword123!");
});

test("Forgot Password opens directly, validates, fits mobile and returns to Login", async ({ page }) =>
{
    const mutations: string[] = [];
    page.on("request", request => { if (request.method() === "POST") mutations.push(request.url()); });
    await prepareAnonymousLogin(page);
    await page.setViewportSize({ height: 667, width: 375 });
    await page.goto("/UTCLSDM/ForgotPassword");
    await expect(page.getByRole("heading", { name: "Reset your password", exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/ForgotPassword$/u);

    const send = page.getByRole("button", { name: "Send reset instructions" });
    await send.click();
    await expect(page.getByRole("alert")).toHaveText("Enter your user name, email, or mobile number.");
    await page.getByRole("textbox", { name: "User name, email, or mobile number" }).fill("fixture-user");
    await expect(page.getByRole("alert")).toHaveCount(0);
    await send.click();
    await expect(page.getByText("Password reset by email is not available yet. Please contact your administrator.")).toBeVisible();
    expect(mutations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(667);

    await page.getByRole("button", { name: "Back to sign in" }).click();
    await expect(page).toHaveURL(/\/login$/u);
    await expect(page.getByRole("heading", { name: "Welcome back", exact: true })).toBeVisible();
});
