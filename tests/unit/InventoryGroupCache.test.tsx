import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { useGroupSave } from "@/Application/Inventory/UseGroup";
import { useActiveGroups } from "@/Application/Inventory/UseSubGroup";
import { authenticationTokenStorage as storage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";

const services = vi.hoisted(() => ({ groups: vi.fn(), save: vi.fn() }));
vi.mock("@/Infrastructure/Inventory/SubGroupService", () => ({ subGroupService: { getActiveGroups: services.groups } }));
vi.mock("@/Infrastructure/Inventory/GroupService", () => ({ groupService: { save: services.save } }));
const clients: QueryClient[] = [];
afterEach(() => { cleanup(); clients.splice(0).forEach(client => client.clear()); storage.clear(); vi.resetAllMocks(); });

it.each([
    { action: "created", payload: { Group_Code: 0, Group_Name: "Added", Group_Category_Code: 2, Group_Is_Active: true }, expected: [ { Col1: 7, Col2: "Existing" }, { Col1: 8, Col2: "Added" } ] },
    { action: "renamed", payload: { Group_Code: 7, Group_Name: "Renamed", Group_Category_Code: 2, Group_Is_Active: true }, expected: [ { Col1: 7, Col2: "Renamed" } ] },
    { action: "deactivated", payload: { Group_Code: 7, Group_Name: "Existing", Group_Category_Code: 2, Group_Is_Active: false }, expected: [] },
])("refreshes SubGroup's cached lookup after a Group is $action", async ({ payload, expected }) =>
{
    storage.setToken("group-cache-test-session");
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    clients.push(client);
    const wrapper = ({ children }: PropsWithChildren) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    services.groups.mockResolvedValueOnce([ { Col1: 7, Col2: "Existing" } ]).mockResolvedValueOnce(expected);
    services.save.mockResolvedValue({ message: "Saved", severity: "success" });
    const lookup = renderHook(() => useActiveGroups(), { wrapper });
    await waitFor(() => expect(lookup.result.current.isSuccess).toBe(true));
    lookup.unmount();
    const save = renderHook(() => useGroupSave(), { wrapper });
    await act(async () => { await save.result.current.mutateAsync(payload); });
    const reopened = renderHook(() => useActiveGroups(), { wrapper });
    await waitFor(() => expect(services.groups).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(reopened.result.current.data).toEqual(expected));
});
