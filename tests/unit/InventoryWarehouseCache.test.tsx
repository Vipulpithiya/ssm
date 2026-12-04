import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { binQueryKeys, useActiveWarehouses } from "@/Application/Inventory/UseBin";
import { useWarehouseSave } from "@/Application/Inventory/UseWarehouse";
import { authenticationTokenStorage as storage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";

const services = vi.hoisted(() => ({ warehouses: vi.fn(), save: vi.fn() }));
vi.mock("@/Infrastructure/Inventory/BinService", () => ({ binService: { getActiveWarehouses: services.warehouses } }));
vi.mock("@/Infrastructure/Inventory/WarehouseService", () => ({ warehouseService: { save: services.save } }));
const clients: QueryClient[] = [];
const token = (user: number, branch: number): string => `test.${btoa(JSON.stringify({ Session_Login_ID: user, Session_Branch_Code: branch, Session_Tenant_Code: 1 }))}.signature`;
function setup()
{
    storage.setToken(token(1, 4));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    clients.push(client);
    const wrapper = ({ children }: PropsWithChildren) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    return { client, wrapper };
}
afterEach(() => { cleanup(); clients.splice(0).forEach(client => client.clear()); storage.clear(); vi.resetAllMocks(); });

describe("BIN warehouse lookup after Warehouse Save", () =>
{
    it.each([
        { action: "created", payload: { WH_Code: 0, WH_Name: "Added", WH_Is_Active: true }, expected: [ { Col1: 7, Col2: "Existing" }, { Col1: 8, Col2: "Added" } ] },
        { action: "renamed", payload: { WH_Code: 7, WH_Name: "Renamed", WH_Is_Active: true }, expected: [ { Col1: 7, Col2: "Renamed" } ] },
        { action: "deactivated", payload: { WH_Code: 7, WH_Name: "Existing", WH_Is_Active: false }, expected: [] },
    ])("refreshes an unmounted BIN lookup when a warehouse is $action", async ({ payload, expected }) =>
    {
        const { wrapper } = setup();
        services.warehouses.mockResolvedValueOnce([ { Col1: 7, Col2: "Existing" } ]).mockResolvedValueOnce(expected);
        services.save.mockResolvedValue({ message: "Saved", severity: "success" });
        const lookup = renderHook(() => useActiveWarehouses(), { wrapper });
        await waitFor(() => expect(lookup.result.current.isSuccess).toBe(true));
        lookup.unmount();
        const save = renderHook(() => useWarehouseSave(), { wrapper });
        await act(async () => { await save.result.current.mutateAsync(payload); });
        const reopened = renderHook(() => useActiveWarehouses(), { wrapper });
        await waitFor(() => expect(services.warehouses).toHaveBeenCalledTimes(2));
        await waitFor(() => expect(reopened.result.current.data).toEqual(expected));
    });

    it("does not invalidate another session's lookup when an old Save finishes", async () =>
    {
        const { client, wrapper } = setup();
        let finish!: (value: unknown) => void;
        services.save.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
        const save = renderHook(() => useWarehouseSave(), { wrapper });
        let pending!: ReturnType<typeof save.result.current.mutateAsync>;
        act(() => { pending = save.result.current.mutateAsync({ WH_Code: 0, WH_Name: "Added", WH_Is_Active: true }); });
        await waitFor(() => expect(services.save).toHaveBeenCalledOnce());
        act(() => storage.setToken(token(2, 5)));
        const key = binQueryKeys.activeWarehouses(storage.getSessionRevision());
        const current = [ { Col1: 99, Col2: "Other user's warehouse" } ];
        client.setQueryData(key, current);
        await act(async () => { finish({ message: "Saved", severity: "success" }); await pending; });
        expect(client.getQueryData(key)).toEqual(current);
        expect(client.getQueryState(key)?.isInvalidated).toBe(false);
    });
});
