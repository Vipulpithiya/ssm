/** One action column group (`Menu_Action_*N`) of a 710306 matrix row. */
export interface RoleMenuAction
{
    readonly code: string;
    readonly name: string;
    readonly description: string | null;
    readonly icon: string | null;
    readonly allowed: boolean;
}

/** Row of GET /api/Administration/Security/Roles/MenuActionMatrix (710306) `Roles_Menu_Action_Matrix`. */
export interface RoleMenuMatrixRow
{
    readonly code: string;
    readonly name: string;
    readonly description: string | null;
    readonly parentCode: string | null;
    readonly icon: string | null;
    readonly sortOrder: string | null;
    readonly isLastLevel: boolean;
    readonly actions: readonly RoleMenuAction[];
}

/** A menu the selected roles reach, with only its allowed actions. */
export interface RoleMenuNode
{
    readonly code: string;
    readonly name: string;
    readonly icon: string | null;
    readonly isLastLevel: boolean;
    readonly actions: readonly RoleMenuAction[];
    readonly children: readonly RoleMenuNode[];
}

type WireRow = Readonly<Record<string, unknown>>;

function text(value: unknown): string | null
{
    if (typeof value === "number") return String(value);
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
}

function flag(value: unknown): boolean
{
    return value === true || value === 1 || value === "1" || (typeof value === "string" && value.toLowerCase() === "true");
}

/** Sorted, de-duplicated positive role codes joined as the API expects: `1,2`. */
export function toRoleCodesParameter(roleCodes: readonly number[]): string
{
    return [ ...new Set(roleCodes.filter((code) => Number.isInteger(code) && code > 0)) ].sort((a, b) => a - b).join(",");
}

/** Maps one wire row, reading `Menu_Action_*1..N` until a numbered group is absent. */
export function mapRoleMenuMatrixRow(row: WireRow): RoleMenuMatrixRow | null
{
    const code = text(row.Menu_Code);
    if (code === null) return null;

    const actions: RoleMenuAction[] = [];
    for (let index = 1; `Menu_Action_Code${index}` in row || `Menu_Action_Name${index}` in row; index += 1)
    {
        const actionCode = text(row[`Menu_Action_Code${index}`]);
        if (actionCode === null) continue;
        actions.push({
            code: actionCode,
            name: text(row[`Menu_Action_Name${index}`]) ?? actionCode,
            description: text(row[`Menu_Action_Description${index}`]),
            icon: text(row[`Menu_Action_Icon${index}`]),
            allowed: flag(row[`Menu_Action_Allowed${index}`]),
        });
    }

    return {
        code,
        name: text(row.Menu_Name) ?? code,
        description: text(row.Menu_Description),
        parentCode: text(row.Menu_Parent_Code),
        icon: text(row.Menu_Icon),
        sortOrder: text(row.Menu_Sort_Order),
        isLastLevel: flag(row.Menu_Is_Last_Level),
        actions,
    };
}

function compareRows(left: RoleMenuMatrixRow, right: RoleMenuMatrixRow): number
{
    if (left.sortOrder !== null || right.sortOrder !== null)
    {
        if (left.sortOrder === null) return 1;
        if (right.sortOrder === null) return -1;
        const bySort = left.sortOrder.localeCompare(right.sortOrder, undefined, { numeric: true });
        if (bySort !== 0) return bySort;
    }
    return left.code.localeCompare(right.code, undefined, { numeric: true });
}

/**
 * Builds the menu tree the selected roles grant: a screen stays when at least one action is allowed,
 * a group stays when any descendant stays. Rows whose parent is missing become roots.
 */
export function buildRoleMenuTree(rows: readonly RoleMenuMatrixRow[]): readonly RoleMenuNode[]
{
    const byCode = new Map<string, RoleMenuMatrixRow>();
    for (const row of rows) if (!byCode.has(row.code)) byCode.set(row.code, row);

    const childrenOf = new Map<string | null, RoleMenuMatrixRow[]>();
    for (const row of byCode.values())
    {
        const parent = row.parentCode !== null && row.parentCode !== row.code && byCode.has(row.parentCode) ? row.parentCode : null;
        const list = childrenOf.get(parent) ?? [];
        list.push(row);
        childrenOf.set(parent, list);
    }

    const visited = new Set<string>();
    const build = (parent: string | null): RoleMenuNode[] =>
        (childrenOf.get(parent) ?? []).toSorted(compareRows).flatMap((row): RoleMenuNode[] =>
        {
            if (visited.has(row.code)) return [];
            visited.add(row.code);
            const children = build(row.code);
            const actions = row.actions.filter((action) => action.allowed);
            if (children.length === 0 && actions.length === 0) return [];
            return [ { code: row.code, name: row.name, icon: row.icon, isLastLevel: row.isLastLevel, actions, children } ];
        });

    return build(null);
}

/** Number of screens (nodes with allowed actions) in a tree. */
export function countRoleMenuScreens(nodes: readonly RoleMenuNode[]): number
{
    return nodes.reduce((total, node) => total + (node.actions.length > 0 ? 1 : 0) + countRoleMenuScreens(node.children), 0);
}
