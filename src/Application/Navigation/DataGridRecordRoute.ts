import { getMenuActionNavigationTarget, resolveMenuActionRoute } from "./MenuActionRoute";

export interface DataGridRecordContext
{
    readonly menuCode: string;
    readonly actionCode: string;
    readonly key: string;
}

export function dataGridRecordContext(state: unknown): DataGridRecordContext | null
{
    const value = (state as { gridRecord?: Partial<DataGridRecordContext> } | null)?.gridRecord;
    return value && typeof value.menuCode === "string" && typeof value.actionCode === "string"
        && typeof value.key === "string" && value.key.trim() ? value as DataGridRecordContext : null;
}

/** Substitute only the database's Key placeholder, preserving all other parameters. */
export function dataGridRecordTarget(template: string | null, key: string): string | null
{
    if (!template || !key.trim()) return null;
    const route = resolveMenuActionRoute(template);
    if (route.kind !== "page") return null;
    const params = new URLSearchParams(route.search);
    const placeholders = [...params].filter(([, value]) => value === "Key").map(([name]) => name);
    if (placeholders.length === 0) return null;
    for (const name of placeholders) params.set(name, key);
    return getMenuActionNavigationTarget({ ...route, search: `?${params}` });
}

export function matchesDataGridRecordTarget(target: string, pathname: string, search: string): boolean
{
    const expected = new URL(target, "https://utclsdm.invalid");
    const current = new URLSearchParams(search);
    expected.searchParams.sort();
    current.sort();
    return expected.pathname.toLocaleLowerCase() === pathname.toLocaleLowerCase() && expected.searchParams.toString() === current.toString();
}
