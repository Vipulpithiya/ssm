import { useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { useState } from "react";
import type { BrandSettings, LoginPageSettings } from "@/Domain/Authentication/Index";
import { loginPageContentCache } from "@/Infrastructure/Authentication/LoginPageContentCache";
import { loadAuthenticationService } from "@/Infrastructure/Authentication/LoadAuthenticationService";
import { BrandSettingsQueryKey } from "./UseBrandSettings";

export interface LoginPageContent
{
    readonly brand: BrandSettings;
    readonly degraded: boolean;
    readonly page: LoginPageSettings;
}

const DefaultPageSettings: LoginPageSettings = {
    leftImage: null,
};

const DefaultBrandSettings: BrandSettings = {
    footerLeftText: "",
    footerLogo: null,
    footerRightText: "",
    poweredByLogo: null,
    poweredByText: "",
};

/** Loads the two anonymous content sources required by the Login screen. */
export function useLoginPageContent(enabled = true): UseQueryResult<LoginPageContent>
{
    const queryClient = useQueryClient();
    const [ cached ] = useState(() => loginPageContentCache.get());

    return useQuery({
        enabled,
        queryFn: async ({ signal }): Promise<LoginPageContent> =>
        {
            const service = loadAuthenticationService();
            const [ brandResult, pageResult ] = await Promise.allSettled([
                service.then((api) => api.getBrandSettingsAsync(signal, "local")),
                service.then((api) => api.getLoginPageSettingsAsync(signal)),
            ]);

            const brand = brandResult.status === "fulfilled" ? brandResult.value : DefaultBrandSettings;
            const page = pageResult.status === "fulfilled" ? pageResult.value : DefaultPageSettings;
            const degraded = brandResult.status === "rejected" || pageResult.status === "rejected";

            if (brandResult.status === "fulfilled")
            {
                queryClient.setQueryData(BrandSettingsQueryKey, brandResult.value);
            }
            if (brandResult.status === "fulfilled" && pageResult.status === "fulfilled")
            {
                loginPageContentCache.set(brandResult.value, pageResult.value);
            }

            return { brand, degraded, page };
        },
        initialData: cached === null ? undefined : {
            brand: cached.brand,
            degraded: false,
            page: cached.page,
        },
        initialDataUpdatedAt: cached?.storedAt,
        placeholderData: {
            brand: DefaultBrandSettings,
            degraded: false,
            page: DefaultPageSettings,
        },
        queryKey: [ "authentication", "login-page-content" ],
        retry: false,
        staleTime: 5 * 60_000,
    });
}
