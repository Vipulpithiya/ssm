import { flattenMenus, type MenuAction, type MenuNode } from "@/Domain/Navigation/Index";

export type PageActionMode = "default" | "new" | "record";

export interface PageActionRoute
{
    readonly kind: "page";
    readonly legacyPath: string;
    readonly mode: PageActionMode;
    readonly recordKey: string | null;
    readonly search: string;
}

export interface DataGridActionRoute
{
    readonly configCode: string;
    readonly kind: "data-grid";
    readonly legacyPath: string;
    readonly search: string;
}

export interface UnsupportedActionRoute
{
    readonly kind: "unsupported";
    readonly reason: string;
    readonly route: string;
}

export type MenuActionRouteResolution = PageActionRoute | DataGridActionRoute | UnsupportedActionRoute;

export interface MenuActionRouteMatch
{
    readonly action: MenuAction | null;
    readonly menu: MenuNode;
}

const InternalRouteOrigin = "https://utclsdm.invalid";

function unsupported(route: string, reason: string): UnsupportedActionRoute
{
    return { kind: "unsupported", reason, route };
}

function normalizedPath(pathname: string): string
{
    return pathname.replace(/^\/+|\/+$/gu, "");
}

function routePathKey(pathname: string): string
{
    return normalizedPath(pathname).toLocaleLowerCase();
}

function canonicalSearch(search: string): string
{
    const params = new URLSearchParams(search);
    params.sort();
    return params.toString();
}

/** Parses a server-provided Menu_Action_Route without turning it into an import/module path. */
export function resolveMenuActionRoute(route: string): MenuActionRouteResolution
{
    const value = route.trim();
    if (!value)
    {
        return unsupported(route, "The action route is empty.");
    }

    if (/^[a-z][a-z\d+.-]*:/iu.test(value) || value.startsWith("//") || value.includes("\\"))
    {
        return unsupported(route, "External, protocol, and backslash routes are not allowed.");
    }

    let parsed: URL;
    try
    {
        parsed = new URL(value, `${InternalRouteOrigin}/`);
    }
    catch
    {
        return unsupported(route, "The action route is not a valid relative route.");
    }

    if (parsed.origin !== InternalRouteOrigin || parsed.hash)
    {
        return unsupported(route, "The action route must be an internal route without a fragment.");
    }

    const legacyPath = normalizedPath(parsed.pathname);
    if (!legacyPath)
    {
        return unsupported(route, "The action route does not contain a page path.");
    }

    if (legacyPath.toLocaleLowerCase() === "datagrid")
    {
        const configCode = parsed.searchParams.get("QString")?.trim() ?? "";
        if (!configCode)
        {
            return unsupported(route, "DataGrid routes require a QString configuration code.");
        }

        return {
            configCode,
            kind: "data-grid",
            legacyPath,
            search: parsed.search,
        };
    }

    const recordKey = parsed.searchParams.get("QString1")?.trim() || null;
    return {
        kind: "page",
        legacyPath,
        mode: recordKey === "0" ? "new" : recordKey === null ? "default" : "record",
        recordKey,
        search: parsed.search,
    };
}

/** Returns the exact internal browser target represented by Menu_Action_Route. */
export function getMenuActionNavigationTarget(route: MenuActionRouteResolution): string | null
{
    if (route.kind === "unsupported")
    {
        return null;
    }

    return `/${route.legacyPath}${route.search}`;
}

/** Opens a fresh record only when the current menu grants a configured New route. */
export function newRecordNavigationTarget(actions: readonly MenuAction[]): string | null
{
    for (const action of actions)
    {
        const route = resolveMenuActionRoute(action.route);
        if (route.kind === "page" && route.mode === "new") return getMenuActionNavigationTarget(route);
    }
    return null;
}

/**
 * Resolves the owning authorized menu for the current browser route.
 * Exact path+query wins. If a form later changes QString1 to a record key,
 * a unique owning menu may still be recovered by page path alone.
 */
export function findMenuActionRouteMatch(
    menus: readonly MenuNode[],
    pathname: string,
    search: string,
): MenuActionRouteMatch | null
{
    const currentPath = routePathKey(pathname);
    const currentSearch = canonicalSearch(search);
    const candidates: Array<{ readonly action: MenuAction; readonly menu: MenuNode; readonly route: MenuActionRouteResolution }> = [];

    for (const menu of flattenMenus(menus))
    {
        for (const action of menu.actions)
        {
            const route = resolveMenuActionRoute(action.route);
            if (route.kind !== "unsupported" && routePathKey(route.legacyPath) === currentPath)
            {
                candidates.push({ action, menu, route });
            }
        }
    }

    const exact = candidates.find((candidate): boolean => canonicalSearch(candidate.route.kind === "unsupported" ? "" : candidate.route.search) === currentSearch);
    if (exact !== undefined)
    {
        return { action: exact.action, menu: exact.menu };
    }

    const menuCodes = new Set(candidates.map((candidate) => candidate.menu.code));
    if (menuCodes.size === 1 && candidates[0] !== undefined)
    {
        return { action: null, menu: candidates[0].menu };
    }

    return null;
}
