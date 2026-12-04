import type { MenuAction, MenuNode } from "@/Domain/Navigation/Index";

/** "Users" → "User", "Categories" → "Category"; words that are not simple plurals stay unchanged. */
export function singularMenuName(name: string): string
{
    const trimmed = name.trim();
    if (/ies$/iu.test(trimmed)) return `${trimmed.slice(0, -3)}y`;
    if (/[^su]s$/iu.test(trimmed)) return trimmed.slice(0, -1);
    return trimmed;
}

/** Toolbar heading for a menu action, e.g. Edit on "Users" → "Edit User". Edit/Delete/View show no help line underneath. */
export function getActionHeading(menu: MenuNode, action: MenuAction | null): { readonly title: string; readonly subtitle: string | null }
{
    const plural = menu.name.trim();
    const singular = singularMenuName(plural);
    const verb = action?.name.trim() ?? "";
    switch (verb.toLocaleLowerCase())
    {
        case "edit":
            return { title: `Edit ${singular}`, subtitle: null };
        case "delete":
            return { title: `Delete ${singular}`, subtitle: null };
        case "view":
            return { title: `View ${plural}`, subtitle: null };
        default:
            return { title: verb ? `${verb} ${singular}` : plural, subtitle: menu.description };
    }
}
