import { expect, test } from "@playwright/test";

/** Exercise the public login configuration on the only supported app/API paths. */
test("UTCLSDM login loads real public UTCLSDMAPI settings", async ({ page }) =>
{
    const responses = new Map<string, number>();
    const scripts: string[] = [];
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("request", (request) =>
    {
        if (request.resourceType() === "script") scripts.push(new URL(request.url()).pathname);
    });
    page.on("response", (response) =>
    {
        const path = new URL(response.url()).pathname;
        if (path.startsWith("/UTCLSDMAPI/api/Login/")) responses.set(path, response.status());
    });
    await page.addInitScript(() => localStorage.removeItem("utclsdm.authentication.token"));
    const origin = process.env.UTCL_SMOKE_ORIGIN;
    await page.goto(origin ? new URL("/UTCLSDM/login", origin).toString() : "/UTCLSDM/login");
    await expect(page).toHaveTitle("UTCLSDM");
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
    await expect.poll(() => responses.get("/UTCLSDMAPI/api/Login/Page/Settings")).toBe(200);
    await expect.poll(() => responses.get("/UTCLSDMAPI/api/Login/Brand/Settings")).toBe(200);
    expect(scripts.some((path) => path.startsWith("/UTCLSDM/assets/"))).toBe(true);
    expect(scripts.some((path) => path.startsWith("/ssm/assets/"))).toBe(false);
    expect(errors).toEqual([]);
});
