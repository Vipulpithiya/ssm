import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { BrandSettingsQueryKey } from "@/Application/Authentication/UseBrandSettings";
import { useLoginPageContent } from "@/Application/Authentication/UseLoginPageContent";

const serviceMocks = vi.hoisted(() => ({
    getBrandSettingsAsync: vi.fn(),
    getLoginPageSettingsAsync: vi.fn(),
}));

const cacheMocks = vi.hoisted(() => ({
    get: vi.fn(() => null),
    set: vi.fn(),
}));

vi.mock("@/Infrastructure/Authentication/AuthenticationService", () => ({
    authenticationService: serviceMocks,
}));
vi.mock("@/Infrastructure/Authentication/LoginPageContentCache", () => ({
    loginPageContentCache: cacheMocks,
}));

function deferred<T>(): { readonly promise: Promise<T>; readonly resolve: (value: T) => void }
{
    let resolve!: (value: T) => void;
    const promise = new Promise<T>((done): void =>
    {
        resolve = done;
    });
    return { promise, resolve };
}

describe("useLoginPageContent", () =>
{
    it("renders fallback content immediately and hydrates branding in the background", async () =>
    {
        const brand = deferred<{
            footerLeftText: string;
            footerLogo: null;
            footerRightText: string;
            poweredByLogo: null;
            poweredByText: string;
        }>();
        const page = deferred<{ leftImage: string | null }>();
        serviceMocks.getBrandSettingsAsync.mockReturnValueOnce(brand.promise);
        serviceMocks.getLoginPageSettingsAsync.mockReturnValueOnce(page.promise);

        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        const wrapper = ({ children }: { readonly children: ReactNode }): React.JSX.Element => (
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        );

        const { result } = renderHook(() => useLoginPageContent(), { wrapper });

        expect(result.current.data?.page.leftImage).toBeNull();
        expect(result.current.isPlaceholderData).toBe(true);

        brand.resolve({
            footerLeftText: "",
            footerLogo: null,
            footerRightText: "",
            poweredByLogo: null,
            poweredByText: "Cradle Information Technologies Private Limited",
        });
        page.resolve({ leftImage: "aW1hZ2U=" });

        await waitFor(() => expect(result.current.data?.page.leftImage).toBe("aW1hZ2U="));
        expect(queryClient.getQueryData(BrandSettingsQueryKey)).toMatchObject({
            poweredByText: "Cradle Information Technologies Private Limited",
        });
        expect(cacheMocks.set).toHaveBeenCalledTimes(1);
        expect(cacheMocks.get).toHaveBeenCalledTimes(1);
    });
});
