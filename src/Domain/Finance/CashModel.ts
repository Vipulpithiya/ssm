/** Record details returned in Result Set 0 of /api/Finance/Cash-Master/Details */
export interface CashDetails
{
    readonly SL_ID?: number;
    readonly SL_Name: string;
    readonly SL_Is_Active: boolean;
}

/** Result sets from GET /api/Finance/Cash-Master/Details */
export interface CashDetailsResult
{
    readonly details: CashDetails | null;
}

/** Payload sent to POST /api/Finance/Cash-Master/Save */
export interface CashSavePayload
{
    readonly SL_ID: number;
    readonly SL_Name: string;
    readonly SL_Is_Active: boolean;
}

/** Client-side form values for Cash master */
export interface CashFormValues
{
    readonly slId: number;
    readonly slName: string;
    readonly slIsActive: boolean;
}

/** Form validation errors */
export interface CashFormErrors
{
    readonly slName?: string;
}

export const INITIAL_CASH_FORM_VALUES: CashFormValues = {
    slId: 0,
    slName: "",
    slIsActive: true,
};

/** Validates Cash master form fields */
export function validateCash(values: CashFormValues): CashFormErrors
{
    const errors: { slName?: string } = {};

    const trimmedName = values.slName.trim();
    if (!trimmedName)
    {
        errors.slName = "Cash Name is required.";
    }
    else if (trimmedName.length > 60)
    {
        errors.slName = "Cash Name cannot exceed 60 characters.";
    }

    return errors;
}

export function hasValidationErrors(errors: CashFormErrors): boolean
{
    return Object.values(errors).some(Boolean);
}
