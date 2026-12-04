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

/** Record details returned in Result Set 1 of /api/Inventory/Group-Master/Details */
export interface GroupDetails
{
    readonly Group_Code?: number;
    readonly Group_Name: string;
    readonly Group_Category_Code: number;
    readonly Group_Is_Active: boolean;
}

/** Result sets from GET /api/Inventory/Group-Master/Details */
export interface GroupDetailsResult
{
    readonly details: GroupDetails | null;
    readonly inactiveCategories: readonly DropdownLookupRow[];
}

/** Payload sent to POST /api/Inventory/Group-Master/Save */
export interface GroupSavePayload
{
    readonly Group_Code: number;
    readonly Group_Name: string;
    readonly Group_Category_Code: number;
    readonly Group_Is_Active: boolean;
}

/** Client-side form values for Group master */
export interface GroupFormValues
{
    readonly groupCode: number;
    readonly groupName: string;
    readonly groupCategoryCode: number | null;
    readonly groupIsActive: boolean;
}

/** Form validation errors */
export interface GroupFormErrors
{
    readonly groupName?: string;
    readonly groupCategoryCode?: string;
}

export const INITIAL_GROUP_FORM_VALUES: GroupFormValues = {
    groupCode: 0,
    groupName: "",
    groupCategoryCode: null,
    groupIsActive: true,
};

/** Validates Group master form fields */
export function validateGroup(values: GroupFormValues): GroupFormErrors
{
    const errors: { groupName?: string; groupCategoryCode?: string } = {};

    const trimmedName = values.groupName.trim();
    if (!trimmedName)
    {
        errors.groupName = "Group Name is required.";
    }
    else if (trimmedName.length > 60)
    {
        errors.groupName = "Group Name cannot exceed 60 characters.";
    }

    if (values.groupCategoryCode === null || values.groupCategoryCode === undefined || values.groupCategoryCode <= 0)
    {
        errors.groupCategoryCode = "Category is required.";
    }

    return errors;
}

export function hasValidationErrors(errors: GroupFormErrors): boolean
{
    return Object.values(errors).some(Boolean);
}

/**
 * Merges active categories with inactive categories from edit load.
 * Preserves active list order, appends inactive categories, and ensures
 * selected Category code is present.
 */
export function mergeCategoryDropdownOptions(
    activeCategories: readonly DropdownLookupRow[],
    inactiveCategories: readonly DropdownLookupRow[] = [],
    selectedCategoryCode?: number | null,
): readonly DropdownLookupOption[]
{
    const options: DropdownLookupOption[] = [];
    const seen = new Set<number>();

    for (const row of activeCategories)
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

    for (const row of inactiveCategories)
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

    if (selectedCategoryCode !== null && selectedCategoryCode !== undefined && selectedCategoryCode > 0 && !seen.has(selectedCategoryCode))
    {
        options.push({
            value: selectedCategoryCode,
            text: `Category: ${selectedCategoryCode}`,
        });
    }

    return options;
}
