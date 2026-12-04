import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { findMenuByCode, getDefaultMenuAction, type MenuNode } from "@/Domain/Navigation/Index";
import { menuService } from "@/Infrastructure/Navigation/Index";
import { getMenuActionNavigationTarget, resolveMenuActionRoute } from "./MenuActionRoute";
import { useLoadingTransition } from "./UseLoadingTransition";

/** Navigate to action index 0 and record a recent menu only for authorized leaf clicks. */
export function useOpenMenu(menus: readonly MenuNode[]): (menuCode: string) => void
{
    const navigate = useNavigate();
    const startNavigation = useLoadingTransition();
    const client = useQueryClient();
    const recent = useMutation({
        mutationFn: (code: string): Promise<void> => menuService.recordRecentMenuAsync(code),
        onSuccess: (): void =>
        {
            void client.invalidateQueries({ queryKey: [ "home" ], predicate: (query) => query.queryKey[2] === "activity" });
        },
    });

    return useCallback((menuCode: string): void =>
    {
        const menu = findMenuByCode(menus, menuCode);
        if (menu?.isLastLevel !== true)
        {
            return;
        }
        const action = getDefaultMenuAction(menu);
        const route = action === null ? null : getMenuActionNavigationTarget(resolveMenuActionRoute(action.route));
        recent.mutate(menu.code);
        startNavigation(() => { void navigate(route ?? `/menu/${encodeURIComponent(menu.code)}`); });
    }, [ menus, navigate, recent, startNavigation ]);
}
