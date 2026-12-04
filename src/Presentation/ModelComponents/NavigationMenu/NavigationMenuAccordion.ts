import { findMenuByCode, type MenuNode } from "@/Domain/Navigation/Index";

function collectMenuSubtreeCodes(menu: MenuNode, result: Set<string>): void
{
    result.add(menu.code);
    for (const child of menu.children)
    {
        collectMenuSubtreeCodes(child, result);
    }
}

/** Keeps only one sibling branch open at each level. */
export function getAccordionExpandedIds<Key extends string | number>(
    menus: readonly MenuNode[],
    expandedIds: readonly Key[],
    changedId: string | number,
): readonly Key[]
{
    const changedCode = String(changedId);
    const isExpanded = expandedIds.some((id): boolean => String(id) === changedCode);
    if (!isExpanded)
    {
        return expandedIds;
    }

    const changedMenu = findMenuByCode(menus, changedCode);
    if (changedMenu === null)
    {
        return expandedIds;
    }

    const siblings = changedMenu.parentCode === null
        ? menus
        : findMenuByCode(menus, changedMenu.parentCode)?.children ?? [];
    const siblingSubtreeCodes = new Set<string>();
    for (const sibling of siblings)
    {
        if (sibling.code !== changedCode)
        {
            collectMenuSubtreeCodes(sibling, siblingSubtreeCodes);
        }
    }

    return expandedIds.filter((id): boolean => !siblingSubtreeCodes.has(String(id)));
}
