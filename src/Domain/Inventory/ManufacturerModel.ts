/** Record details returned in Result Set 0 / Manufacturer_Master_Details of /api/Inventory/Manufacturer-Master/Details */
export interface ManufacturerDetails
{
    readonly Manufacturer_Code?: number;
    readonly Manufacturer_Name: string;
    readonly Manufacturer_Is_Active: boolean;
}

/** Result sets from GET /api/Inventory/Manufacturer-Master/Details */
export interface ManufacturerDetailsResult
{
    readonly details: ManufacturerDetails | null;
}

/** Payload sent to POST /api/Inventory/Manufacturer-Master/Save */
export interface ManufacturerSavePayload
{
    readonly Manufacturer_Code: number;
    readonly Manufacturer_Name: string;
    readonly Manufacturer_Is_Active: boolean;
}

/** Client-side form values for Manufacturer master */
export interface ManufacturerFormValues
{
    readonly manufacturerCode: number;
    readonly manufacturerName: string;
    readonly manufacturerIsActive: boolean;
}

/** Form validation errors */
export interface ManufacturerFormErrors
{
    readonly manufacturerName?: string;
}

export const INITIAL_MANUFACTURER_FORM_VALUES: ManufacturerFormValues = {
    manufacturerCode: 0,
    manufacturerName: "",
    manufacturerIsActive: true,
};

/** Validates Manufacturer master form fields */
export function validateManufacturer(values: ManufacturerFormValues): ManufacturerFormErrors
{
    const errors: { manufacturerName?: string } = {};

    const trimmedName = values.manufacturerName.trim();
    if (!trimmedName)
    {
        errors.manufacturerName = "Manufacturer Name is required.";
    }
    else if (trimmedName.length > 60)
    {
        errors.manufacturerName = "Manufacturer Name cannot exceed 60 characters.";
    }

    return errors;
}

export function hasValidationErrors(errors: ManufacturerFormErrors): boolean
{
    return Object.values(errors).some(Boolean);
}
