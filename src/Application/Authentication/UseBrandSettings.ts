import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useState } from "react";
import type { BrandSettings } from "@/Domain/Authentication/Index";
import { loginPageContentCache } from "@/Infrastructure/Authentication/LoginPageContentCache";
import { loadAuthenticationService } from "@/Infrastructure/Authentication/LoadAuthenticationService";

export const BrandSettingsQueryKey = [ "authentication", "brand-settings" ] as const;

/** Loads common application brand/footer settings. */
export function useBrandSettings(): UseQueryResult<BrandSettings>
{
    const [ cached ] = useState(() => loginPageContentCache.get());
    return useQuery({
        initialData: cached?.brand,
        initialDataUpdatedAt: cached?.storedAt,
        queryFn: async ({ signal }): Promise<BrandSettings> => (await loadAuthenticationService()).getBrandSettingsAsync(signal),
        queryKey: BrandSettingsQueryKey,
        retry: 1,
        staleTime: 5 * 60_000,
    });
}
