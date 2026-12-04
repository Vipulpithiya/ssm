import type { MenuAction, MenuNode } from "@/Domain/Navigation/Index";
import { apiClient, type ApiLoadingMode } from "@/Infrastructure/Api/Index";
import type { MenuActionWire, MenuResponse, MenuWire } from "./MenuWireContracts";

function nullableText(value: string | null | undefined): string | null
{
    const normalized = value?.trim();
    return normalized ? normalized : null;
}

function requiredText(value: string | null | undefined): string | null
{
    return nullableText(value);
}

function compareMenuRows(left: MenuWire, right: MenuWire): number
{
    const leftSort = nullableText(left.Menu_Sort_Order);
    const rightSort = nullableText(right.Menu_Sort_Order);
    if (leftSort !== null || rightSort !== null)
    {
        if (leftSort === null)
        {
            return 1;
        }
        if (rightSort === null)
        {
            return -1;
        }
        const sortCompare = leftSort.localeCompare(rightSort, undefined, { numeric: true });
        if (sortCompare !== 0)
        {
            return sortCompare;
        }
    }

    return (left.Menu_Code ?? "").localeCompare(right.Menu_Code ?? "", undefined, { numeric: true });
}

function mapActions(rows: readonly MenuActionWire[]): ReadonlyMap<string, readonly MenuAction[]>
{
    const byMenu = new Map<string, MenuAction[]>();
    for (const row of rows)
    {
        const menuCode = requiredText(row.Menu_Code);
        const code = requiredText(row.Action_Code);
        const route = requiredText(row.Menu_Action_Route);
        if (menuCode === null || code === null || route === null)
        {
            continue;
        }

        const actions = byMenu.get(menuCode) ?? [];
        actions.push({ code, name: row.Action_Name ?? "", route, icon: nullableText(row.Action_Icon) });
        byMenu.set(menuCode, actions);
    }

    return byMenu;
}

export function buildMenuHierarchy(menuRows: readonly MenuWire[], actionRows: readonly MenuActionWire[]): readonly MenuNode[]
{
    const actionsByMenu = mapActions(actionRows);
    const rows = menuRows
        .filter((row): boolean => requiredText(row.Menu_Code) !== null && requiredText(row.Menu_Name) !== null)
        .toSorted(compareMenuRows);
    const nodes = new Map<string, MenuNode>();

    for (const row of rows)
    {
        const code = requiredText(row.Menu_Code);
        const name = requiredText(row.Menu_Name);
        if (code === null || name === null)
        {
            continue;
        }

        nodes.set(code, {
            actions: actionsByMenu.get(code) ?? [],
            children: [],
            code,
            description: row.Menu_Description ?? null,
            icon: nullableText(row.Menu_Icon),
            isLastLevel: row.Menu_Is_Last_Level === true,
            name: row.Menu_Name!,
            parentCode: nullableText(row.Menu_Parent_Code),
            sortOrder: nullableText(row.Menu_Sort_Order),
        });
    }

    const roots: MenuNode[] = [];
    for (const node of nodes.values())
    {
        const parent = node.parentCode === null ? undefined : nodes.get(node.parentCode);
        if (parent === undefined)
        {
            roots.push(node);
            continue;
        }

        (parent.children as MenuNode[]).push(node);
    }

    const sortChildren = (items: readonly MenuNode[]): void =>
    {
        (items as MenuNode[]).sort((left, right): number =>
        {
            const leftSort = left.sortOrder;
            const rightSort = right.sortOrder;
            if (leftSort !== null || rightSort !== null)
            {
                if (leftSort === null)
                {
                    return 1;
                }
                if (rightSort === null)
                {
                    return -1;
                }
                const sortCompare = leftSort.localeCompare(rightSort, undefined, { numeric: true });
                if (sortCompare !== 0)
                {
                    return sortCompare;
                }
            }

            return left.code.localeCompare(right.code, undefined, { numeric: true });
        });
        for (const item of items)
        {
            sortChildren(item.children);
        }
    };

    sortChildren(roots);
    return roots;
}

class MenuService
{
    public async recordRecentMenuAsync(menuCode: string): Promise<void>
    {
        const response = await apiClient.post<{
            tables?: { Login_Menu_Recent_Update?: readonly { ReturnVal?: number; ReturnMessage?: string }[] };
            outputParameters?: { ResultVal?: number; ResultMessage?: string };
        }>("/api/Profile/Recent-Menus/Update", { Menu_Code: menuCode }, { loadingMode: "background" });
        const result = response.data.tables?.Login_Menu_Recent_Update?.[0];
        const value = result?.ReturnVal ?? response.data.outputParameters?.ResultVal;
        if (value === undefined || value < 1)
        {
            throw new Error("Recent menu could not be saved.");
        }
    }

    public async getMenusAsync(signal?: AbortSignal, loadingMode?: ApiLoadingMode): Promise<readonly MenuNode[]>
    {
        const response = await apiClient.get<MenuResponse>("/api/Login/Branch/Menu", { signal, loadingMode });
        return buildMenuHierarchy(
            response.data.tables.Login_Branch_Menus ?? [],
            response.data.tables.Login_Branch_Menus_Actions ?? [],
        );
    }
}

export const menuService = new MenuService();
