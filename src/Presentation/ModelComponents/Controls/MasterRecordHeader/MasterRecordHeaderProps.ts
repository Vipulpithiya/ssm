/** Display-only record identity and audit values, independent of profile data loading. */
export interface MasterRecordHeaderProps
{
    /** Saved record label. */
    readonly recordName: string;

    /** Native integer record identifier. */
    readonly recordCode: number;

    /** Resolved creator display name. */
    readonly createdBy: string | null;

    /** ISO creation timestamp. */
    readonly createdAt: string | null;

    /** Resolved latest modifier, when present. */
    readonly modifiedBy: string | null;

    /** ISO modification timestamp, when present. */
    readonly modifiedAt: string | null;
}
