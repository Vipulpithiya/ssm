import { expect, test, type Page } from "@playwright/test";

test.use({ hasTouch: true });

interface ThemeRippleCapture
{
    readonly clipPaths: readonly string[];
    readonly blending: string;
    readonly duration: number;
}

type ThemeRippleWindow = Window & { themeRippleCaptures: ThemeRippleCapture[] };

async function openLogin(page: Page): Promise<void>
{
    await page.route("**/UTCLSDMAPI/**", (route) => route.fulfill({ json: { outputParameters: {}, tables: {} } }));
    await page.addInitScript(() =>
    {
        const captures = (window as ThemeRippleWindow).themeRippleCaptures = [];
        const animate = Element.prototype.animate;
        Element.prototype.animate = function (keyframes, options)
        {
            const animation = animate.call(this, keyframes, options);
            const effect = animation.effect;
            if (effect instanceof KeyframeEffect && effect.pseudoElement === "::view-transition-new(root)")
            {
                captures.push({
                    clipPaths: effect.getKeyframes().map((frame) => String(frame["clipPath"])),
                    blending: getComputedStyle(document.documentElement, effect.pseudoElement).mixBlendMode,
                    duration: Number(effect.getTiming().duration),
                });
            }
            return animation;
        };
    });
    await page.goto("/UTCLSDM/login");
}

for (const input of [ "mouse", "touch", "keyboard" ] as const)
{
    test(`theme ripple begins at the button center with ${input}`, async ({ page }) =>
    {
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await openLogin(page);
        const toggle = page.getByRole("button", { name: "Switch to dark theme" });
        await expect(toggle).toBeVisible();
        const origin = await toggle.evaluate((button) =>
        {
            const bounds = button.getBoundingClientRect();
            const x = bounds.left + bounds.width / 2;
            const y = bounds.top + bounds.height / 2;
            const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)));
            return { x, y, radius };
        });

        if (input === "keyboard") await toggle.press("Enter");
        else if (input === "touch") await toggle.tap({ position: { x: 4, y: 4 } });
        else await toggle.click({ position: { x: 4, y: 4 } });

        await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
        const captures = () => page.evaluate(() => (window as ThemeRippleWindow).themeRippleCaptures);
        await expect.poll(async () => (await captures()).length).toBe(1);
        const [ reveal ] = await captures();
        expect(reveal?.blending).toBe("normal");
        expect(reveal?.duration).toBe(450);
        expect(reveal?.clipPaths).toHaveLength(2);
        for (const [ index, frame ] of reveal!.clipPaths.entries())
        {
            const circle = /^circle\(([\d.]+)px at ([\d.]+)px ([\d.]+)px\)$/u.exec(frame);
            expect(Number(circle?.[1])).toBe(index === 0 ? 0 : origin.radius);
            expect(Number(circle?.[2])).toBeCloseTo(origin.x, 1);
            expect(Number(circle?.[3])).toBeCloseTo(origin.y, 1);
        }

        await expect.poll(() => page.evaluate(() => document.getAnimations().some(({ effect }) =>
            effect instanceof KeyframeEffect && effect.pseudoElement === "::view-transition-new(root)"))).toBe(false);
        await page.getByRole("button", { name: "Switch to light theme" }).click();
        await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
        await expect.poll(async () => (await captures()).length).toBe(2);
    });
}

for (const fallback of [ "reduced motion", "unsupported view transitions" ] as const)
{
    test(`theme still changes with ${fallback}`, async ({ page }) =>
    {
        if (fallback === "reduced motion") await page.emulateMedia({ reducedMotion: "reduce" });
        else await page.addInitScript(() => Object.defineProperty(document, "startViewTransition", { value: undefined }));
        await openLogin(page);
        await page.getByRole("button", { name: "Switch to dark theme" }).click();
        await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
        expect(await page.evaluate(() => (window as ThemeRippleWindow).themeRippleCaptures)).toEqual([]);
        await page.reload();
        await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
    });
}
