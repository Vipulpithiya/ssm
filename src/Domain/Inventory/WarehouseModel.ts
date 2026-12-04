/** Record details returned in Result Set 0 of /api/Inventory/Warehouse-Master/Details */
export interface WarehouseDetails
{
    readonly WH_Code?: number;
    readonly WH_Name: string;
    readonly WH_Is_Active: boolean;
}

/** Result sets from GET /api/Inventory/Warehouse-Master/Details */
export interface WarehouseDetailsResult
{
    readonly details: WarehouseDetails | null;
}

/** Payload sent to POST /api/Inventory/Warehouse-Master/Save */
export interface WarehouseSavePayload
{
    readonly WH_Code: number;
    readonly WH_Name: string;
    readonly WH_Is_Active: boolean;
}

/** Client-side form values for Warehouse master */
export interface WarehouseFormValues
{
    readonly whCode: number;
    readonly whName: string;
    readonly whIsActive: boolean;
}

/** Form validation errors */
export interface WarehouseFormErrors
{
    readonly whName?: string;
}

export const INITIAL_WAREHOUSE_FORM_VALUES: WarehouseFormValues = {
    whCode: 0,
    whName: "",
    whIsActive: true,
};

/** Validates Warehouse master form fields */
export function validateWarehouse(values: WarehouseFormValues): WarehouseFormErrors
{
    const errors: { whName?: string } = {};

    const trimmedName = values.whName.trim();
    if (!trimmedName)
    {
        errors.whName = "Warehouse Name is required.";
    }
    else if (trimmedName.length > 60)
    {
        errors.whName = "Warehouse Name cannot exceed 60 characters.";
    }

    return errors;
}

export function hasValidationErrors(errors: WarehouseFormErrors): boolean
{
    return Object.values(errors).some(Boolean);
}
