import type { MenuNode } from "@/Domain/Navigation/Index";

export interface MenuScreenProps
{
    readonly menu: MenuNode;
    readonly record?: { readonly key: string; readonly actionCode: string };
}
