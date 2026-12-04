/** Record details returned in Result Set 0 / UOM_Master_Details of /api/Inventory/UOM-Master/Details */
export interface UomDetails
{
    readonly UOM_Code?: number;
    readonly UOM_Name: string;
    readonly UOM_Is_Active: boolean;
}

/** Result sets from GET /api/Inventory/UOM-Master/Details */
export interface UomDetailsResult
{
    readonly details: UomDetails | null;
}

/** Payload sent to POST /api/Inventory/UOM-Master/Save */
export interface UomSavePayload
{
    readonly UOM_Code: number;
    readonly UOM_Name: string;
    readonly UOM_Is_Active: boolean;
}

/** Client-side form values for UOM master */
export interface UomFormValues
{
    readonly uomCode: number;
    readonly uomName: string;
    readonly uomIsActive: boolean;
}

/** Form validation errors */
export interface UomFormErrors
{
    readonly uomName?: string;
}

export const INITIAL_UOM_FORM_VALUES: UomFormValues = {
    uomCode: 0,
    uomName: "",
    uomIsActive: true,
};

/** Validates UOM master form fields */
export function validateUom(values: UomFormValues): UomFormErrors
{
    const errors: { uomName?: string } = {};

    const trimmedName = values.uomName.trim();
    if (!trimmedName)
    {
        errors.uomName = "UOM Name is required.";
    }
    else if (trimmedName.length > 15)
    {
        errors.uomName = "UOM Name cannot exceed 15 characters.";
    }

    return errors;
}

export function hasValidationErrors(errors: UomFormErrors): boolean
{
    return Object.values(errors).some(Boolean);
}
