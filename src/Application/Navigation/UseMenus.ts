import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useAuthentication } from "@/Application/Authentication/Index";
import type { MenuNode } from "@/Domain/Navigation/Index";
import type { ApiLoadingMode } from "@/Infrastructure/Api/Index";
import { menuService } from "@/Infrastructure/Navigation/Index";
import { MenuQueryKey } from "./NavigationQueryKeys";

/** Loads the menus/actions authorized for the authenticated user in the current branch. */
export function useMenus(loadingMode?: ApiLoadingMode): UseQueryResult<readonly MenuNode[]>
{
    const authentication = useAuthentication();
    const branchCode = authentication.session?.branchCode ?? 0;

    return useQuery({
        enabled: authentication.status === "authenticated" && branchCode > 0,
        queryFn: ({ signal }): Promise<readonly MenuNode[]> => menuService.getMenusAsync(signal, loadingMode),
        queryKey: [ ...MenuQueryKey, branchCode ],
        retry: 2,
        retryDelay: 1000,
        retryOnMount: false,
        staleTime: 60_000,
    });
}
