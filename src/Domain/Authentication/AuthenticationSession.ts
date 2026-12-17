/** One Branch available to the authenticated user. */
export interface AuthenticationBranch
{
    readonly branchCode: number;
    readonly branchName: string;
    /** Null when Session/Initialize does not return Tenant_Code. */
    readonly tenantCode: number | null;
    /** Null when Session/Initialize does not return Tenant_Name. */
    readonly tenantName: string | null;
}

/** Safe session data returned by Login/Session/Initialize. */
export interface AuthenticationSession
{
    readonly displayName: string;
    readonly profilePicture: string | null;
    readonly employeeCode: string | null;
    readonly branchCode: number;
    readonly passwordChangedAt: string | null;
    readonly branches: readonly AuthenticationBranch[];
}
