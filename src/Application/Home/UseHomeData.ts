import { queryOptions, useQuery } from "@tanstack/react-query";
import { useAuthentication } from "@/Application/Authentication/Index";
import { getHomeActivityAsync, getHomeSummaryAsync } from "@/Infrastructure/Home/HomeService";
import type { ApiLoadingMode } from "@/Infrastructure/Api/Index";

export function homeSummaryQueryOptions(branchCode: number, loadingMode?: ApiLoadingMode)
{
    return queryOptions({
        queryKey: [ "home", branchCode, "summary" ],
        queryFn: ({ signal }) => getHomeSummaryAsync(signal, loadingMode),
        retry: 2,
        retryDelay: 1000,
        retryOnMount: false,
        staleTime: 30_000,
        refetchOnWindowFocus: false,
    });
}

/**
 * Cache Home data separately for each authorized branch.
 * The summary (Home/Initialize) also carries tenant branding used by the shell on every route,
 * so it always loads; `activityEnabled` gates only the optional Home/Activity request.
 */
export function useHomeData(activityEnabled = true)
{
    const authentication = useAuthentication();
    const canLoad = authentication.status === "authenticated" && !authentication.passwordChangeRequired;
    const branchCode = authentication.session?.branchCode ?? 0;
    const summary = useQuery({
        ...homeSummaryQueryOptions(branchCode),
        enabled: canLoad,
    });
    const activity = useQuery({
        enabled: canLoad && activityEnabled,
        queryKey: [ "home", branchCode, "activity" ],
        queryFn: ({ signal }) => getHomeActivityAsync(signal),
        retry: 2,
        retryDelay: 1000,
        staleTime: 30_000,
        refetchOnWindowFocus: false,
    });
    return { summary, activity };
}
