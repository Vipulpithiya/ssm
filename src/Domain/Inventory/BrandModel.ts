/** Record details returned in Result Set 0 / Brand_Master_Details of /api/Inventory/Brand-Master/Details */
export interface BrandDetails
{
    readonly Brand_Code?: number;
    readonly Brand_Name: string;
    readonly Brand_Is_Active: boolean;
}

/** Result sets from GET /api/Inventory/Brand-Master/Details */
export interface BrandDetailsResult
{
    readonly details: BrandDetails | null;
}

/** Payload sent to POST /api/Inventory/Brand-Master/Save */
export interface BrandSavePayload
{
    readonly Brand_Code: number;
    readonly Brand_Name: string;
    readonly Brand_Is_Active: boolean;
}

/** Client-side form values for Brand master */
export interface BrandFormValues
{
    readonly brandCode: number;
    readonly brandName: string;
    readonly brandIsActive: boolean;
}

/** Form validation errors */
export interface BrandFormErrors
{
    readonly brandName?: string;
}

export const INITIAL_BRAND_FORM_VALUES: BrandFormValues = {
    brandCode: 0,
    brandName: "",
    brandIsActive: true,
};

/** Validates Brand master form fields */
export function validateBrand(values: BrandFormValues): BrandFormErrors
{
    const errors: { brandName?: string } = {};

    const trimmedName = values.brandName.trim();
    if (!trimmedName)
    {
        errors.brandName = "Brand Name is required.";
    }
    else if (trimmedName.length > 60)
    {
        errors.brandName = "Brand Name cannot exceed 60 characters.";
    }

    return errors;
}

export function hasValidationErrors(errors: BrandFormErrors): boolean
{
    return Object.values(errors).some(Boolean);
}
