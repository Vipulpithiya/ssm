/** One action granted to the current user for one menu in the active branch. */
export interface MenuAction
{
    readonly code: string;
    readonly name: string;
    readonly route: string;
    readonly icon?: string | null;
}

/** One authorized application menu node. */
export interface MenuNode
{
    readonly code: string;
    readonly name: string;
    readonly description: string | null;
    readonly parentCode: string | null;
    readonly icon: string | null;
    readonly sortOrder: string | null;
    readonly isLastLevel: boolean;
    readonly actions: readonly MenuAction[];
    readonly children: readonly MenuNode[];
}

/** The default action is the first granted action in API response order. */
export function getDefaultMenuAction(menu: MenuNode | null | undefined): MenuAction | null
{
    return menu?.actions[0] ?? null;
}

/** Flattens an authorized menu hierarchy without changing its server-derived order. */
export function flattenMenus(menus: readonly MenuNode[]): readonly MenuNode[]
{
    const result: MenuNode[] = [];
    const visit = (items: readonly MenuNode[]): void =>
    {
        for (const item of items)
        {
            result.push(item);
            visit(item.children);
        }
    };

    visit(menus);
    return result;
}

/** Returns an authorized menu by code. */
export function findMenuByCode(menus: readonly MenuNode[], menuCode: string | null | undefined): MenuNode | null
{
    if (!menuCode)
    {
        return null;
    }

    return flattenMenus(menus).find((menu): boolean => menu.code === menuCode) ?? null;
}

/** Returns whether the current menu grants one action by code or name. */
export function hasMenuAction(menu: MenuNode | null | undefined, action: string): boolean
{
    const normalized = action.trim().toLocaleLowerCase();
    return menu?.actions.some((item): boolean => item.code.toLocaleLowerCase() === normalized || item.name.toLocaleLowerCase() === normalized) === true;
}

/** Returns whether an action object exactly matches one granted by the current menu. */
export function isAuthorizedMenuAction(menu: MenuNode | null | undefined, action: MenuAction): boolean
{
    return menu?.actions.some((allowed): boolean =>
        allowed.code === action.code
        && allowed.name === action.name
        && allowed.route === action.route) === true;
}

/** Returns ancestor menu codes from root to immediate parent for one menu. */
export function getAncestorMenuCodes(menus: readonly MenuNode[], menuCode: string | null | undefined): readonly string[]
{
    if (!menuCode)
    {
        return [];
    }

    const flat = flattenMenus(menus);
    const byCode = new Map(flat.map((menu): readonly [ string, MenuNode ] => [ menu.code, menu ]));
    const ancestors: string[] = [];
    let parentCode = byCode.get(menuCode)?.parentCode ?? null;
    while (parentCode !== null)
    {
        ancestors.unshift(parentCode);
        parentCode = byCode.get(parentCode)?.parentCode ?? null;
    }

    return ancestors;
}

/**
 * Filters the menu tree by name (case-insensitive). A matching group keeps all of its
 * children; a non-matching group is kept only when a descendant matches.
 */
export function filterMenus(menus: readonly MenuNode[], query: string): readonly MenuNode[]
{
    const normalized = query.trim().toLocaleLowerCase();
    if (normalized.length === 0)
    {
        return menus;
    }

    const result: MenuNode[] = [];
    for (const menu of menus)
    {
        if (menu.name.toLocaleLowerCase().includes(normalized))
        {
            result.push(menu);
            continue;
        }

        const children = filterMenus(menu.children, normalized);
        if (children.length > 0)
        {
            result.push({ ...menu, children });
        }
    }

    return result;
}
