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

/** Record details returned in Result Set 1 of /api/Inventory/BIN-Master/Details */
export interface BinDetails
{
    readonly BIN_Code?: number;
    readonly BIN_Name: string;
    readonly BIN_WH_Code: number;
    readonly BIN_Is_Active: boolean;
}

/** Result sets from GET /api/Inventory/BIN-Master/Details */
export interface BinDetailsResult
{
    readonly details: BinDetails | null;
    readonly inactiveWarehouses: readonly DropdownLookupRow[];
}

/** Payload sent to POST /api/Inventory/BIN-Master/Save */
export interface BinSavePayload
{
    readonly BIN_Code: number;
    readonly BIN_Name: string;
    readonly BIN_WH_Code: number;
    readonly BIN_Is_Active: boolean;
}

/** Client-side form values for BIN master */
export interface BinFormValues
{
    readonly binCode: number;
    readonly binName: string;
    readonly binWhCode: number | null;
    readonly binIsActive: boolean;
}

/** Form validation errors */
export interface BinFormErrors
{
    readonly binName?: string;
    readonly binWhCode?: string;
}

export const INITIAL_BIN_FORM_VALUES: BinFormValues = {
    binCode: 0,
    binName: "",
    binWhCode: null,
    binIsActive: true,
};

/** Validates BIN master form fields */
export function validateBin(values: BinFormValues): BinFormErrors
{
    const errors: { binName?: string; binWhCode?: string } = {};

    const trimmedName = values.binName.trim();
    if (!trimmedName)
    {
        errors.binName = "BIN Name is required.";
    }
    else if (trimmedName.length > 60)
    {
        errors.binName = "BIN Name cannot exceed 60 characters.";
    }

    if (values.binWhCode === null || values.binWhCode === undefined || values.binWhCode <= 0)
    {
        errors.binWhCode = "Warehouse is required.";
    }

    return errors;
}

export function hasValidationErrors(errors: BinFormErrors): boolean
{
    return Object.values(errors).some(Boolean);
}

/**
 * Merges active warehouses with inactive warehouses from edit load.
 * Preserves active list order, appends inactive warehouses, and ensures
 * selected Warehouse code is present.
 */
export function mergeWarehouseDropdownOptions(
    activeWarehouses: readonly DropdownLookupRow[],
    inactiveWarehouses: readonly DropdownLookupRow[] = [],
    selectedWhCode?: number | null,
): readonly DropdownLookupOption[]
{
    const options: DropdownLookupOption[] = [];
    const seen = new Set<number>();

    for (const row of activeWarehouses)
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

    for (const row of inactiveWarehouses)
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

    if (selectedWhCode !== null && selectedWhCode !== undefined && selectedWhCode > 0 && !seen.has(selectedWhCode))
    {
        options.push({
            value: selectedWhCode,
            text: `Warehouse: ${selectedWhCode}`,
        });
    }

    return options;
}
