import { useQuery } from "@tanstack/react-query";
import { useAuthentication } from "@/Application/Authentication/Index";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { dataGridService } from "@/Infrastructure/DataGrid/DataGridService";

export function useDataGridInitialization(queryString: string | null)
{
    const authentication = useAuthentication();
    const branch = authentication.session?.branchCode ?? 0;
    const tenant = authentication.session?.branches.find((item) => item.branchCode === branch)?.tenantCode ?? 0;
    const enabled = queryString !== null && branch > 0 && authentication.status === "authenticated" && !authentication.passwordChangeRequired;
    const identityKey = [ "data-grid", authenticationTokenStorage.getSessionRevision(), tenant, branch, queryString ] as const;
    const initialized = useQuery({
        queryKey: [ ...identityKey, "initialize" ],
        queryFn: ({ signal }) => dataGridService.initialize(queryString!, signal),
        enabled,
        staleTime: 60_000,
        retry: false,
    });
    return { initialized, identityKey, enabled };
}

export function useDataGrid(queryString: string)
{
    const { initialized, identityKey, enabled } = useDataGridInitialization(queryString);
    const records = useQuery({
        queryKey: [ ...identityKey, "rows", initialized.data?.dropDownValue, initialized.data?.buttonClick ],
        queryFn: ({ signal }) => dataGridService.execute(queryString, initialized.data!, signal),
        enabled: enabled && initialized.isSuccess,
        staleTime: 0,
        retry: false,
    });
    return { initialized, identityKey, records };
}
