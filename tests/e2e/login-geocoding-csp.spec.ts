import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

test("Login follows BigDataCloud's redirect under the deployed CSP and submits the resolved location", async ({ context, page }) => {
    const config = readFileSync("deploy/iis/web.config", "utf8");
    const policy = /<add name="Content-Security-Policy" value="([^"]+)"/u.exec(config)?.[1];
    if (!policy) throw new Error("The deployment CSP is missing.");
    await context.grantPermissions([ "geolocation" ]);
    await context.setGeolocation({ latitude: 16.513143, longitude: 80.637595, accuracy: 73 });
    await page.addInitScript(() => localStorage.removeItem("utclsdm.authentication.token"));
    let payload: Record<string, unknown> | undefined;
    let initialRequests = 0;
    let redirectedRequests = 0;
    // Playwright route handlers only intercept the first URL in a redirect chain.
    // CDP intercepts every hop, keeping simulated GPS coordinates off the real provider.
    const cdp = await context.newCDPSession(page);
    const json = (requestId: string, body: unknown) => cdp.send("Fetch.fulfillRequest", {
        requestId, responseCode: 200, responseHeaders: [
            { name: "Content-Type", value: "application/json" },
            { name: "Access-Control-Allow-Origin", value: "*" },
        ], body: Buffer.from(JSON.stringify(body)).toString("base64"),
    });
    cdp.on("Fetch.requestPaused", async event => {
        const url = new URL(event.request.url);
        if (url.pathname === "/UTCLSDM/login") {
            const response = await cdp.send("Fetch.getResponseBody", { requestId: event.requestId });
            await cdp.send("Fetch.fulfillRequest", {
                requestId: event.requestId, responseCode: 200,
                responseHeaders: [ ...(event.responseHeaders ?? []), { name: "Content-Security-Policy", value: policy } ],
                body: response.base64Encoded ? response.body : Buffer.from(response.body).toString("base64"),
            });
        } else if (url.hostname === "api.bigdatacloud.net") {
            initialRequests++;
            await cdp.send("Fetch.fulfillRequest", {
                requestId: event.requestId, responseCode: 307, responseHeaders: [
                    { name: "Location", value: `https://api-bdc.io${url.pathname}${url.search}` },
                    { name: "Access-Control-Allow-Origin", value: "*" },
                ], body: "",
            });
        } else if (url.hostname === "api-bdc.io") {
            redirectedRequests++;
            expect(Object.fromEntries(url.searchParams)).toEqual({ latitude: "16.513143", longitude: "80.637595", localityLanguage: "en" });
            await json(event.requestId, { lookupSource: "coordinates", locality: "Vijayawada", city: "Vijayawada", principalSubdivision: "Andhra Pradesh", countryName: "India" });
        } else if (url.hostname.endsWith("ipify.org")) {
            await json(event.requestId, { ip: "203.0.113.10" });
        } else if (url.pathname.endsWith("/Login/Authentication")) {
            payload = JSON.parse(event.request.postData!) as Record<string, unknown>;
            await json(event.requestId, { tables: { Login_Check: [ { ReturnVal: 0, ReturnMessage: "Test sign-in intercepted." } ] }, outputParameters: {} });
        } else if (url.pathname.endsWith("/Login/Page/Settings")) {
            await json(event.requestId, { tables: { Login_Page_Settings: [ { Login_Page_Welcome_Text: "Location test" } ] } });
        } else {
            await json(event.requestId, { tables: { Brand_Settings: [] } });
        }
    });
    await cdp.send("Fetch.enable", { patterns: [
        { urlPattern: "*/UTCLSDM/login", requestStage: "Response" },
        { urlPattern: "*/UTCLSDMAPI/*", requestStage: "Request" },
        ...[ "api.ipify.org", "api64.ipify.org", "api.bigdatacloud.net", "api-bdc.io" ]
            .map(host => ({ urlPattern: `https://${host}/*`, requestStage: "Request" })),
    ] });

    await page.goto("/UTCLSDM/login");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    expect(payload).toBeUndefined();
    expect(initialRequests).toBe(0);
    await page.getByRole("textbox", { name: "User name, email, or mobile number" }).fill("fixture-user");
    await page.getByLabel("Password", { exact: true }).fill("FixturePassword123!");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect.poll(() => payload).toBeDefined();
    expect(payload).toMatchObject({
        Login_Latitude: 16.513143, Login_Longitude: 80.637595, Login_Accuracy: 73,
        Login_Location: "Vijayawada, Andhra Pradesh, India",
    });
    expect(initialRequests).toBe(1);
    expect(redirectedRequests).toBe(1);
    await expect(page.getByRole("alert").getByText("Test sign-in intercepted.", { exact: true })).toBeVisible();
    await cdp.detach();
});
