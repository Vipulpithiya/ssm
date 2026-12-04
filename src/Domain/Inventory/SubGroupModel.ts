/** Dropdown lookup item with Col1 (Code) and Col2 (Name) */
export interface DropdownLookupRow
{
    readonly Col1: number;
    readonly Col2: string;
}

export interface DropdownLookupOption
{
    readonly text: string;
    readonly value: number;
}

/** Record details returned in Result Set 1 of /api/Inventory/SubGroup-Master/Details */
export interface SubGroupDetails
{
    readonly SubGroup_Code?: number;
    readonly SubGroup_Name: string;
    readonly SubGroup_Group_Code: number;
    readonly SubGroup_Is_Active: boolean;
}

/** Result sets from GET /api/Inventory/SubGroup-Master/Details */
export interface SubGroupDetailsResult
{
    readonly details: SubGroupDetails | null;
    readonly inactiveGroups: readonly DropdownLookupRow[];
}

/** Payload sent to POST /api/Inventory/SubGroup-Master/Save */
export interface SubGroupSavePayload
{
    readonly SubGroup_Code: number;
    readonly SubGroup_Name: string;
    readonly SubGroup_Group_Code: number;
    readonly SubGroup_Is_Active: boolean;
}

/** Client-side form values for SubGroup master */
export interface SubGroupFormValues
{
    readonly subGroupCode: number;
    readonly subGroupName: string;
    readonly subGroupGroupCode: number | null;
    readonly subGroupIsActive: boolean;
}

/** Form validation errors */
export interface SubGroupFormErrors
{
    readonly subGroupName?: string;
    readonly subGroupGroupCode?: string;
}

export const INITIAL_SUBGROUP_FORM_VALUES: SubGroupFormValues = {
    subGroupCode: 0,
    subGroupName: "",
    subGroupGroupCode: null,
    subGroupIsActive: true,
};

/** Validates SubGroup master form fields */
export function validateSubGroup(values: SubGroupFormValues): SubGroupFormErrors
{
    const errors: { subGroupName?: string; subGroupGroupCode?: string } = {};

    const trimmedName = values.subGroupName.trim();
    if (!trimmedName)
    {
        errors.subGroupName = "SubGroup Name is required.";
    }
    else if (trimmedName.length > 60)
    {
        errors.subGroupName = "SubGroup Name cannot exceed 60 characters.";
    }

    if (values.subGroupGroupCode === null || values.subGroupGroupCode === undefined || values.subGroupGroupCode <= 0)
    {
        errors.subGroupGroupCode = "Group is required.";
    }

    return errors;
}

export function hasValidationErrors(errors: SubGroupFormErrors): boolean
{
    return Object.values(errors).some(Boolean);
}

/**
 * Merges active groups with inactive groups from edit load.
 * Preserves active list order, appends inactive groups, and ensures
 * selected Group code is present.
 */
export function mergeGroupDropdownOptions(
    activeGroups: readonly DropdownLookupRow[],
    inactiveGroups: readonly DropdownLookupRow[] = [],
    selectedGroupCode?: number | null,
): readonly DropdownLookupOption[]
{
    const options: DropdownLookupOption[] = [];
    const seen = new Set<number>();

    for (const row of activeGroups)
    {
        if (!seen.has(row.Col1))
        {
            seen.add(row.Col1);
            options.push({
                value: row.Col1,
                text: row.Col2,
            });
        }
    }

    for (const row of inactiveGroups)
    {
        if (!seen.has(row.Col1))
        {
            seen.add(row.Col1);
            options.push({
                value: row.Col1,
                text: row.Col2,
            });
        }
    }

    if (selectedGroupCode !== null && selectedGroupCode !== undefined && selectedGroupCode > 0 && !seen.has(selectedGroupCode))
    {
        options.push({
            value: selectedGroupCode,
            text: `Group: ${selectedGroupCode}`,
        });
    }

    return options;
}
