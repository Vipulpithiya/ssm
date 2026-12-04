import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useBankDetails, useBankSave } from "@/Application/Finance/UseBank";
import { useCashDetails } from "@/Application/Finance/UseCash";
import { useFinanceActiveGroups, useGeneralLedgerDetails } from "@/Application/Finance/UseGeneralLedger";
import { usePaymentModeDetails } from "@/Application/Finance/UsePaymentModes";
import { useSubLedgerActiveGL, useSubLedgerDetails } from "@/Application/Finance/UseSubLedger";
import { AuthenticationProvider } from "@/Application/Authentication/AuthenticationProvider";
import { useAuthentication } from "@/Application/Authentication/UseAuthentication";
import { authenticationService } from "@/Infrastructure/Authentication/AuthenticationService";
import { authenticationTokenStorage as storage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";

const services = vi.hoisted(() => ({
    bank: { getDetails: vi.fn(), save: vi.fn() },
    cash: { getDetails: vi.fn() },
    ledger: { getDetails: vi.fn(), getActiveGroups: vi.fn() },
    payment: { getDetails: vi.fn() },
    subLedger: { getDetails: vi.fn(), getActiveGL: vi.fn() },
}));
vi.mock("@/Infrastructure/Finance/BankService", () => ({ bankService: services.bank }));
vi.mock("@/Infrastructure/Finance/CashService", () => ({ cashService: services.cash }));
vi.mock("@/Infrastructure/Finance/GeneralLedgerService", () => ({ generalLedgerService: services.ledger }));
vi.mock("@/Infrastructure/Finance/PaymentModesService", () => ({ paymentModesService: services.payment }));
vi.mock("@/Infrastructure/Finance/SubLedgerService", () => ({ subLedgerService: services.subLedger }));

const clients: QueryClient[] = [];
const token = (user: number, branch: number, expires = 100): string =>
    `test.${btoa(JSON.stringify({ Session_Login_ID: user, Session_Branch_Code: branch, Session_Tenant_Code: 1, exp: expires }))}.signature`;
function setup(authenticated = false)
{
    storage.setToken(token(1, 4));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    clients.push(client);
    const wrapper = ({ children }: PropsWithChildren) => <QueryClientProvider client={client}>
        {authenticated ? <AuthenticationProvider>{children}</AuthenticationProvider> : children}
    </QueryClientProvider>;
    return { client, wrapper };
}
afterEach(() => { cleanup(); clients.splice(0).forEach(client => client.clear()); storage.clear(); vi.resetAllMocks(); vi.restoreAllMocks(); });

const queries = [
    { name: "Bank details", read: () => useBankDetails(7).data, load: services.bank.getDetails },
    { name: "Cash details", read: () => useCashDetails(7).data, load: services.cash.getDetails },
    { name: "GL details", read: () => useGeneralLedgerDetails(7).data, load: services.ledger.getDetails },
    { name: "Payment Mode details", read: () => usePaymentModeDetails(7).data, load: services.payment.getDetails },
    { name: "Sub Ledger details", read: () => useSubLedgerDetails(7).data, load: services.subLedger.getDetails },
    { name: "active finance groups", read: () => useFinanceActiveGroups().data, load: services.ledger.getActiveGroups },
    { name: "active GLs", read: () => useSubLedgerActiveGL().data, load: services.subLedger.getActiveGL },
];

describe("finance cache isolation", () =>
{
    it.each(queries)("refetches $name for another branch and user without reusing cached data", async ({ read, load }) =>
    {
        const { wrapper } = setup();
        const first = { details: { SL_ID: 7, SL_Name: "Original account" } };
        const branch = { details: { SL_ID: 7, SL_Name: "Other branch account" } };
        const user = { details: { SL_ID: 7, SL_Name: "Other user account" } };
        load.mockResolvedValueOnce(first);
        const { result } = renderHook(read, { wrapper });
        await waitFor(() => expect(result.current).toEqual(first));
        let finish!: (value: unknown) => void;
        load.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        act(() => storage.setToken(token(1, 5)));
        await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
        expect(result.current).toBeUndefined();
        await act(async () => { finish(branch); });
        await waitFor(() => expect(result.current).toEqual(branch));
        load.mockResolvedValueOnce(user);
        act(() => storage.setToken(token(2, 5)));
        await waitFor(() => expect(result.current).toEqual(user));
        expect(load).toHaveBeenCalledTimes(3);
    });

    it("keeps the current cache through renewal of the same user's branch token", async () =>
    {
        const { wrapper } = setup();
        services.bank.getDetails.mockResolvedValue({ details: { SL_ID: 7, SL_Name: "Same account" } });
        const { result } = renderHook(() => useBankDetails(7), { wrapper });
        await waitFor(() => expect(result.current.isSuccess).toBe(true));
        act(() => storage.renewToken(token(1, 4, 200)));
        expect(result.current.data?.details?.SL_Name).toBe("Same account");
        expect(services.bank.getDetails).toHaveBeenCalledTimes(1);
    });

    it("ignores a previous branch's late query response", async () =>
    {
        const { wrapper } = setup();
        let finish!: (value: unknown) => void;
        services.bank.getDetails.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }))
            .mockResolvedValueOnce({ details: { SL_ID: 7, SL_Name: "Current branch" } });
        const { result } = renderHook(() => useBankDetails(7), { wrapper });
        await waitFor(() => expect(services.bank.getDetails).toHaveBeenCalledOnce());
        act(() => storage.setToken(token(1, 5)));
        await waitFor(() => expect(result.current.data?.details?.SL_Name).toBe("Current branch"));
        await act(async () => { finish({ details: { SL_ID: 7, SL_Name: "Old branch" } }); });
        expect(result.current.data?.details?.SL_Name).toBe("Current branch");
    });

    it("does not invalidate the replacement user's cache when an old Save finishes", async () =>
    {
        const { client, wrapper } = setup();
        const invalidate = vi.spyOn(client, "invalidateQueries");
        let finish!: (value: unknown) => void;
        services.bank.save.mockImplementation(() => new Promise(resolve => { finish = resolve; }));
        const { result } = renderHook(() => useBankSave(), { wrapper });
        let request!: ReturnType<typeof result.current.mutateAsync>;
        act(() => { request = result.current.mutateAsync({ SL_ID: 7, SL_Name: "Bank", SL_IFSC_Code: "TEST0000001", SL_Account_No: "123", SL_Is_Active: true }); });
        await waitFor(() => expect(services.bank.save).toHaveBeenCalledOnce());
        act(() => storage.setToken(token(2, 5)));
        await act(async () => { finish({ message: "Saved", severity: "success" }); await request; });
        expect(invalidate).not.toHaveBeenCalled();
    });

    it("removes finance caches on logout", async () =>
    {
        vi.spyOn(authenticationService, "getSessionAsync").mockResolvedValue({ displayName: "Tester", branchCode: 4, branches: [], employeeCode: null, profilePicture: null, passwordChangedAt: "2026-10-01" });
        const { client, wrapper } = setup(true);
        const { result } = renderHook(() => useAuthentication(), { wrapper });
        await waitFor(() => expect(result.current.status).toBe("authenticated"));
        client.setQueryData([ "finance", storage.getSessionRevision(), "bank-master", "details", 7 ], { private: "previous session" });
        act(() => result.current.logout());
        expect(client.getQueriesData({ queryKey: [ "finance" ] })).toEqual([]);
    });
});
