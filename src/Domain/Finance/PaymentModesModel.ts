/** Record details returned in Result Set 0 of /api/Finance/Payment-Mode/Details */
export interface PaymentModeDetails
{
    readonly Payment_Mode_Code?: number;
    readonly Payment_Mode_Name: string;
    readonly Payment_Mode_Is_Active: boolean;
    readonly Payment_Mode_Branch_Code?: number;
}

/** Result sets from GET /api/Finance/Payment-Mode/Details */
export interface PaymentModeDetailsResult
{
    readonly details: PaymentModeDetails | null;
}

/** Payload sent to POST /api/Finance/Payment-Mode/Save */
export interface PaymentModeSavePayload
{
    readonly Payment_Mode_Code: number;
    readonly Payment_Mode_Name: string;
    readonly Payment_Mode_Branch_Code: number;
    readonly Payment_Mode_Is_Active: boolean;
}

/** Client-side form values for Payment Mode master */
export interface PaymentModeFormValues
{
    readonly paymentModeCode: number;
    readonly paymentModeName: string;
    readonly paymentModeIsActive: boolean;
}

/** Form validation errors */
export interface PaymentModeFormErrors
{
    readonly paymentModeName?: string;
}

export const INITIAL_PAYMENT_MODE_FORM_VALUES: PaymentModeFormValues = {
    paymentModeCode: 0,
    paymentModeName: "",
    paymentModeIsActive: true,
};

/** Validates Payment Mode master form fields */
export function validatePaymentMode(values: PaymentModeFormValues): PaymentModeFormErrors
{
    const errors: { paymentModeName?: string } = {};

    const trimmedName = values.paymentModeName.trim();
    if (!trimmedName)
    {
        errors.paymentModeName = "Payment Mode Name is required.";
    }
    else if (trimmedName.length > 30)
    {
        errors.paymentModeName = "Payment Mode Name cannot exceed 30 characters.";
    }

    return errors;
}

export function hasValidationErrors(errors: PaymentModeFormErrors): boolean
{
    return Object.values(errors).some(Boolean);
}
