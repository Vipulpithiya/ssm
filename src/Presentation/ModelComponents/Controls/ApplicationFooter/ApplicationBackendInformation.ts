/** Safe backend metadata supplied by the owning profile's authenticated loader. */
export interface ApplicationBackendInformation
{
    /** Backend application release version. */
    readonly version: string;

    /** Source-control revision. */
    readonly commitId?: string;

    /** ISO build timestamp with its server-supplied presentation offset. */
    readonly builtAt?: string;

    /** ISO commit timestamp with its server-supplied presentation offset. */
    readonly committedAt?: string;

    /** Backend environment name. */
    readonly environment?: string;

    /** Backend runtime description. */
    readonly runtime?: string;
}
