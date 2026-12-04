/** One Branch available to the authenticated user. */
export interface AuthenticationBranch
{
    readonly branchCode: number;
    readonly branchName: string;
    readonly tenantCode: number;
    readonly tenantName: string;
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
