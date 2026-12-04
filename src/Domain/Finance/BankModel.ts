/** Record details returned in Result Set 0 of /api/Finance/Bank-Master/Details */
export interface BankDetails
{
    readonly SL_ID?: number;
    readonly SL_Name: string;
    readonly SL_Is_Active: boolean;
    readonly SL_IFSC_Code: string;
    readonly SL_Account_No: string;
}

/** Result sets from GET /api/Finance/Bank-Master/Details */
export interface BankDetailsResult
{
    readonly details: BankDetails | null;
}

/** Payload sent to POST /api/Finance/Bank-Master/Save */
export interface BankSavePayload
{
    readonly SL_ID: number;
    readonly SL_Name: string;
    readonly SL_Is_Active: boolean;
    readonly SL_IFSC_Code: string;
    readonly SL_Account_No: string;
}

/** Client-side form values for Bank master */
export interface BankFormValues
{
    readonly slId: number;
    readonly slName: string;
    readonly slAccountNo: string;
    readonly slIfscCode: string;
    readonly slIsActive: boolean;
}

/** Form validation errors */
export interface BankFormErrors
{
    readonly slName?: string;
    readonly slAccountNo?: string;
    readonly slIfscCode?: string;
}

export const INITIAL_BANK_FORM_VALUES: BankFormValues = {
    slId: 0,
    slName: "",
    slAccountNo: "",
    slIfscCode: "",
    slIsActive: true,
};

/** Validates Bank master form fields */
export function validateBank(values: BankFormValues): BankFormErrors
{
    const errors: { slName?: string; slAccountNo?: string; slIfscCode?: string } = {};

    const trimmedName = values.slName.trim();
    if (!trimmedName)
    {
        errors.slName = "Bank Name is required.";
    }
    else if (trimmedName.length > 60)
    {
        errors.slName = "Bank Name cannot exceed 60 characters.";
    }

    const trimmedAccountNo = values.slAccountNo.trim();
    if (!trimmedAccountNo)
    {
        errors.slAccountNo = "Account Number is required.";
    }
    else if (trimmedAccountNo.length > 16)
    {
        errors.slAccountNo = "Account Number cannot exceed 16 characters.";
    }

    const trimmedIfsc = values.slIfscCode.trim();
    if (!trimmedIfsc)
    {
        errors.slIfscCode = "IFSC Code is required.";
    }
    else if (trimmedIfsc.length > 11)
    {
        errors.slIfscCode = "IFSC Code cannot exceed 11 characters.";
    }
    else if (!/^[A-Za-z0-9]{11}$/.test(trimmedIfsc))
    {
        errors.slIfscCode = "IFSC Code must be 11 alphanumeric characters.";
    }

    return errors;
}

export function hasValidationErrors(errors: BankFormErrors): boolean
{
    return Object.values(errors).some(Boolean);
}
