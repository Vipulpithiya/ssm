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

/** Record details returned in Result Set 0 of /api/Finance/Customer-Master/Details */
export interface CustomerDetails
{
    readonly SL_ID?: number;
    readonly SL_Name: string;
    readonly SL_City?: string | null;
    readonly SL_Is_Supplier: boolean;
    readonly SL_State_Code?: number | null;
    readonly SL_Is_Active: boolean;
    readonly SL_Contact_Person?: string | null;
    readonly SL_Email?: string | null;
    readonly SL_Mobile_No1?: string | null;
    readonly SL_Address1?: string | null;
    readonly SL_Address2?: string | null;
    readonly SL_Address3?: string | null;
    readonly SL_PIN?: string | null;
    readonly SL_WebSite?: string | null;
    readonly SL_GSTIN?: string | null;
    readonly SL_PAN_No?: string | null;
    readonly SL_IFSC_Code?: string | null;
    readonly SL_Account_No?: string | null;
    readonly SL_Is_SMS_Enabled?: boolean | null;
    readonly SL_Customer_Type_Code?: number | null;
    readonly SL_Customer_Credit_Limit?: number | null;
    readonly SL_Customer_Credit_Days?: number | null;
}

/** Result sets from GET /api/Finance/Customer-Master/Details */
export interface CustomerDetailsResult
{
    readonly details: CustomerDetails | null;
}

/** Payload sent to POST /api/Finance/Customer-Master/Save (22 required parameters) */
export interface CustomerSavePayload
{
    readonly SL_ID: number;
    readonly SL_Name: string;
    readonly SL_City: string;
    readonly SL_Is_Supplier: boolean;
    readonly SL_State_Code: number;
    readonly SL_Is_Active: boolean;
    readonly SL_Contact_Person: string;
    readonly SL_Email: string;
    readonly SL_Mobile_No1: string;
    readonly SL_Address1: string;
    readonly SL_Address2: string;
    readonly SL_Address3: string;
    readonly SL_PIN: string;
    readonly SL_WebSite: string;
    readonly SL_GSTIN: string;
    readonly SL_PAN_No: string;
    readonly SL_IFSC_Code: string;
    readonly SL_Account_No: string;
    readonly SL_Is_SMS_Enabled: boolean;
    readonly SL_Customer_Type_Code: number;
    readonly SL_Customer_Credit_Limit: number;
    readonly SL_Customer_Credit_Days: number;
}

/** Client-side form values for Customer Master */
export interface CustomerFormValues
{
    readonly slId: number;
    readonly slName: string;
    readonly slContactPerson: string;
    readonly slMobileNo1: string;
    readonly slEmail: string;
    readonly slWebSite: string;
    readonly slAddress1: string;
    readonly slAddress2: string;
    readonly slAddress3: string;
    readonly slCity: string;
    readonly slPin: string;
    readonly slStateCode: number | null;
    readonly slGstin: string;
    readonly slPanNo: string;
    readonly slAccountNo: string;
    readonly slIfscCode: string;
    readonly slCustomerTypeCode: number | null;
    readonly slCustomerCreditLimit: string;
    readonly slCustomerCreditDays: string;
    readonly slIsSupplier: boolean;
    readonly slIsSmsEnabled: boolean;
    readonly slIsActive: boolean;
}

/** Form validation errors */
export interface CustomerFormErrors
{
    readonly slName?: string;
    readonly slCustomerTypeCode?: string;
    readonly slContactPerson?: string;
    readonly slMobileNo1?: string;
    readonly slEmail?: string;
    readonly slWebSite?: string;
    readonly slAddress1?: string;
    readonly slAddress2?: string;
    readonly slAddress3?: string;
    readonly slCity?: string;
    readonly slPin?: string;
    readonly slStateCode?: string;
    readonly slGstin?: string;
    readonly slPanNo?: string;
    readonly slAccountNo?: string;
    readonly slIfscCode?: string;
    readonly slCustomerCreditLimit?: string;
    readonly slCustomerCreditDays?: string;
}

export const INITIAL_CUSTOMER_FORM_VALUES: CustomerFormValues = {
    slId: 0,
    slName: "",
    slContactPerson: "",
    slMobileNo1: "",
    slEmail: "",
    slWebSite: "",
    slAddress1: "",
    slAddress2: "",
    slAddress3: "",
    slCity: "",
    slPin: "",
    slStateCode: null,
    slGstin: "",
    slPanNo: "",
    slAccountNo: "",
    slIfscCode: "",
    slCustomerTypeCode: null,
    slCustomerCreditLimit: "0.00",
    slCustomerCreditDays: "0",
    slIsSupplier: false,
    slIsSmsEnabled: false,
    slIsActive: true,
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_REGEX = /^[6-9]\d{9}$/;
const PIN_REGEX = /^\d{6}$/;
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i;
const ACCOUNT_NO_REGEX = /^\d{9,16}$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/i;

/** Validates Customer master form fields */
export function validateCustomer(values: CustomerFormValues): CustomerFormErrors
{
    const errors: { -readonly [K in keyof CustomerFormErrors]?: string } = {};

    // 1. Customer Type (Required)
    if (values.slCustomerTypeCode === null || values.slCustomerTypeCode <= 0)
    {
        errors.slCustomerTypeCode = "Customer Type is required.";
    }

    // 2. Customer Name (Required, max 60)
    const trimmedName = values.slName.trim();
    if (!trimmedName)
    {
        errors.slName = "Customer Name is required.";
    }
    else if (trimmedName.length > 60)
    {
        errors.slName = "Customer Name must not exceed 60 characters.";
    }

    // 3. Contact Person (Required, max 60)
    const trimmedContact = values.slContactPerson.trim();
    if (!trimmedContact)
    {
        errors.slContactPerson = "Contact Person is required.";
    }
    else if (trimmedContact.length > 60)
    {
        errors.slContactPerson = "Contact Person must not exceed 60 characters.";
    }

    // 4. Mobile Number (Required, 10-digit format starting with 6-9)
    const trimmedMobile = values.slMobileNo1.trim();
    if (!trimmedMobile)
    {
        errors.slMobileNo1 = "Mobile Number is required.";
    }
    else if (!MOBILE_REGEX.test(trimmedMobile))
    {
        errors.slMobileNo1 = "Enter a valid 10-digit mobile number.";
    }

    // 5. Email (Required, valid email format, max 256)
    const trimmedEmail = values.slEmail.trim();
    if (!trimmedEmail)
    {
        errors.slEmail = "Email is required.";
    }
    else if (trimmedEmail.length > 256)
    {
        errors.slEmail = "Email must not exceed 256 characters.";
    }
    else if (!EMAIL_REGEX.test(trimmedEmail))
    {
        errors.slEmail = "Enter a valid email address.";
    }

    // 6. Website (Required, max 128)
    const trimmedWebsite = values.slWebSite.trim();
    if (!trimmedWebsite)
    {
        errors.slWebSite = "Website is required.";
    }
    else if (trimmedWebsite.length > 128)
    {
        errors.slWebSite = "Website must not exceed 128 characters.";
    }

    // 7. Address Line 1 (Required, max 60)
    const trimmedAddr1 = values.slAddress1.trim();
    if (!trimmedAddr1)
    {
        errors.slAddress1 = "Address Line 1 is required.";
    }
    else if (trimmedAddr1.length > 60)
    {
        errors.slAddress1 = "Address Line 1 must not exceed 60 characters.";
    }

    // 8. Address Line 2 (Required, max 60)
    const trimmedAddr2 = values.slAddress2.trim();
    if (!trimmedAddr2)
    {
        errors.slAddress2 = "Address Line 2 is required.";
    }
    else if (trimmedAddr2.length > 60)
    {
        errors.slAddress2 = "Address Line 2 must not exceed 60 characters.";
    }

    // 9. Address Line 3 (Required, max 60)
    const trimmedAddr3 = values.slAddress3.trim();
    if (!trimmedAddr3)
    {
        errors.slAddress3 = "Address Line 3 is required.";
    }
    else if (trimmedAddr3.length > 60)
    {
        errors.slAddress3 = "Address Line 3 must not exceed 60 characters.";
    }

    // 10. City (Required, max 40)
    const trimmedCity = values.slCity.trim();
    if (!trimmedCity)
    {
        errors.slCity = "City is required.";
    }
    else if (trimmedCity.length > 40)
    {
        errors.slCity = "City must not exceed 40 characters.";
    }

    // 11. PIN Code (Required, 6 digits)
    const trimmedPin = values.slPin.trim();
    if (!trimmedPin)
    {
        errors.slPin = "PIN Code is required.";
    }
    else if (!PIN_REGEX.test(trimmedPin))
    {
        errors.slPin = "PIN Code must be exactly 6 digits.";
    }

    // 12. State (Required)
    if (values.slStateCode === null || values.slStateCode <= 0)
    {
        errors.slStateCode = "State is required.";
    }

    // 13. GSTIN (Required, valid 15-char GSTIN format)
    const trimmedGstin = values.slGstin.trim().toUpperCase();
    if (!trimmedGstin)
    {
        errors.slGstin = "GSTIN is required.";
    }
    else if (!GSTIN_REGEX.test(trimmedGstin))
    {
        errors.slGstin = "Enter a valid 15-character GSTIN.";
    }

    // 14. PAN Number (Required, valid 10-char PAN format)
    const trimmedPan = values.slPanNo.trim().toUpperCase();
    if (!trimmedPan)
    {
        errors.slPanNo = "PAN Number is required.";
    }
    else if (!PAN_REGEX.test(trimmedPan))
    {
        errors.slPanNo = "Enter a valid 10-character PAN number.";
    }

    // 15. Account Number (Required, 9 to 16 digits)
    const trimmedAccountNo = values.slAccountNo.trim();
    if (!trimmedAccountNo)
    {
        errors.slAccountNo = "Bank Account Number is required.";
    }
    else if (!ACCOUNT_NO_REGEX.test(trimmedAccountNo))
    {
        errors.slAccountNo = "Account Number must be between 9 and 16 digits.";
    }

    // 16. IFSC Code (Required, valid 11-char IFSC format)
    const trimmedIfsc = values.slIfscCode.trim().toUpperCase();
    if (!trimmedIfsc)
    {
        errors.slIfscCode = "Bank IFSC Code is required.";
    }
    else if (!IFSC_REGEX.test(trimmedIfsc))
    {
        errors.slIfscCode = "Enter a valid 11-character IFSC code (e.g. SBIN0001234).";
    }

    // 17. Credit Limit (Numeric >= 0)
    const trimmedLimit = values.slCustomerCreditLimit.trim();
    if (trimmedLimit !== "")
    {
        const numLimit = Number(trimmedLimit);
        if (Number.isNaN(numLimit) || numLimit < 0)
        {
            errors.slCustomerCreditLimit = "Credit Limit must be a non-negative number.";
        }
    }

    // 18. Credit Days (Integer >= 0)
    const trimmedDays = values.slCustomerCreditDays.trim();
    if (trimmedDays !== "")
    {
        const numDays = Number(trimmedDays);
        if (Number.isNaN(numDays) || numDays < 0 || !Number.isInteger(numDays))
        {
            errors.slCustomerCreditDays = "Credit Days must be a non-negative whole number.";
        }
    }

    return errors;
}

/** Check if there are any active validation errors */
export function hasValidationErrors(errors: CustomerFormErrors): boolean
{
    return Object.values(errors).some((msg) => typeof msg === "string" && msg.trim() !== "");
}

/** Merges active dropdown options with the currently selected code if missing */
export function mergeDropdownOptions(
    rows: readonly DropdownLookupRow[],
    selectedCode?: number | null,
): readonly DropdownLookupOption[]
{
    const options: DropdownLookupOption[] = rows.map((row) => ({
        value: row.Col1,
        text: row.Col2,
    }));
    const seen = new Set(options.map((opt) => opt.value));

    if (selectedCode !== null && selectedCode !== undefined && selectedCode > 0 && !seen.has(selectedCode))
    {
        options.push({
            value: selectedCode,
            text: `Code: ${selectedCode}`,
        });
    }

    return options;
}
