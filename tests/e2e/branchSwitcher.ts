import type { BrowserContext } from "@playwright/test";

/** The header hides the branch switcher with CSS. Shows it again so tests can still cover switching branches. */
export async function showBranchSwitcher(context: BrowserContext): Promise<void>
{
    await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () =>
    {
        const style = document.createElement("style");
        style.textContent = ".application-header__content .application-header__branch-trigger { display: inline-flex !important; }";
        document.head.append(style);
    }));
}
