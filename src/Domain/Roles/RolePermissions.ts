import type { MenuNode } from "@/Domain/Navigation/Index";

export interface RolePermissionRow
{
    readonly Role_Menu_Action_Menu_Code: string;
    readonly Role_Menu_Action_Action_Code: string;
}

/** Use actual DB pair identifiers, never inferred action names. */
export function permissionKey(menuCode: string, actionCode: string): string
{
    return JSON.stringify([ menuCode, actionCode ]);
}

function grantedKeys(rows: readonly RolePermissionRow[]): ReadonlySet<string>
{
    return new Set(rows.map((row) => permissionKey(row.Role_Menu_Action_Menu_Code, row.Role_Menu_Action_Action_Code)));
}

/** Keep only role-granted actions and their parent menu hierarchy. */
export function onlyGrantedMenus(menus: readonly MenuNode[], assigned: readonly RolePermissionRow[]): readonly MenuNode[]
{
    const granted = grantedKeys(assigned);
    const filter = (nodes: readonly MenuNode[]): MenuNode[] => nodes.flatMap((node) =>
    {
        const actions = node.actions.filter((action) => granted.has(permissionKey(node.code, action.code)));
        const children = filter(node.children);
        return actions.length || children.length ? [ { ...node, actions, children } ] : [];
    });
    return filter(menus);
}

/** Keep unresolvable grants visible as their original DB codes; do not silently omit them. */
export function unrepresentedPermissions(menus: readonly MenuNode[], assigned: readonly RolePermissionRow[]): readonly RolePermissionRow[]
{
    const all = new Set<string>();
    const visit = (nodes: readonly MenuNode[]): void =>
    {
        for (const node of nodes)
        {
            for (const action of node.actions) all.add(permissionKey(node.code, action.code));
            visit(node.children);
        }
    };
    visit(menus);
    return assigned.filter((row) => !all.has(permissionKey(row.Role_Menu_Action_Menu_Code, row.Role_Menu_Action_Action_Code)));
}

/** Every server-defined action available for assignment (regardless of current check state). */
export function catalogPermissionRows(menus: readonly MenuNode[]): readonly RolePermissionRow[]
{
    const rows: RolePermissionRow[] = [];
    const visit = (nodes: readonly MenuNode[]): void =>
    {
        for (const node of nodes)
        {
            for (const action of node.actions)
            {
                rows.push({ Role_Menu_Action_Menu_Code: node.code, Role_Menu_Action_Action_Code: action.code });
            }
            visit(node.children);
        }
    };
    visit(menus);
    return rows;
}

export function selectedPermissionRows(menus: readonly MenuNode[], selected: ReadonlySet<string>): readonly RolePermissionRow[]
{
    return catalogPermissionRows(menus).filter((row) => selected.has(permissionKey(row.Role_Menu_Action_Menu_Code, row.Role_Menu_Action_Action_Code)));
}

export function updateSelection(selected: ReadonlySet<string>, keys: readonly string[], checked: boolean): Set<string>
{
    const next = new Set(selected);
    for (const key of keys)
    {
        if (checked) next.add(key);
        else next.delete(key);
    }
    return next;
}
