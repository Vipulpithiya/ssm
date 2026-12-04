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

/** Record details returned in Result Set 0 of /api/Finance/Supplier-Master/Details */
export interface SupplierDetails
{
    readonly SL_ID?: number;
    readonly SL_Name: string;
    readonly SL_City?: string | null;
    readonly SL_Is_Customer: boolean;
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
    readonly SL_Supplier_Type_Code?: number | null;
    readonly SL_Supplier_Credit_Limit?: number | null;
    readonly SL_Supplier_Credit_Days?: number | null;
}

/** Result sets from GET /api/Finance/Supplier-Master/Details */
export interface SupplierDetailsResult
{
    readonly details: SupplierDetails | null;
}

/** Payload sent to POST /api/Finance/Supplier-Master/Save (22 required parameters) */
export interface SupplierSavePayload
{
    readonly SL_ID: number;
    readonly SL_Name: string;
    readonly SL_City: string;
    readonly SL_Is_Customer: boolean;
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
    readonly SL_Supplier_Type_Code: number;
    readonly SL_Supplier_Credit_Limit: number;
    readonly SL_Supplier_Credit_Days: number;
}

/** Client-side form values for Supplier Master */
export interface SupplierFormValues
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
    readonly slSupplierTypeCode: number | null;
    readonly slSupplierCreditLimit: string;
    readonly slSupplierCreditDays: string;
    readonly slIsCustomer: boolean;
    readonly slIsSmsEnabled: boolean;
    readonly slIsActive: boolean;
}

/** Form validation errors */
export interface SupplierFormErrors
{
    readonly slName?: string;
    readonly slSupplierTypeCode?: string;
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
    readonly slSupplierCreditLimit?: string;
    readonly slSupplierCreditDays?: string;
}

export const INITIAL_SUPPLIER_FORM_VALUES: SupplierFormValues = {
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
    slSupplierTypeCode: null,
    slSupplierCreditLimit: "0.00",
    slSupplierCreditDays: "0",
    slIsCustomer: false,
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

/** Validates Supplier master form fields */
export function validateSupplier(values: SupplierFormValues): SupplierFormErrors
{
    const errors: { -readonly [K in keyof SupplierFormErrors]?: string } = {};

    // 1. Supplier Type (Required)
    if (values.slSupplierTypeCode === null || values.slSupplierTypeCode <= 0)
    {
        errors.slSupplierTypeCode = "Supplier Type is required.";
    }

    // 2. Supplier Name (Required, max 60)
    const trimmedName = values.slName.trim();
    if (!trimmedName)
    {
        errors.slName = "Supplier Name is required.";
    }
    else if (trimmedName.length > 60)
    {
        errors.slName = "Supplier Name cannot exceed 60 characters.";
    }

    // 2. Contact Person (Required, max 60)
    const trimmedContact = values.slContactPerson.trim();
    if (!trimmedContact)
    {
        errors.slContactPerson = "Contact Person is required.";
    }
    else if (trimmedContact.length > 60)
    {
        errors.slContactPerson = "Contact Person cannot exceed 60 characters.";
    }

    // 3. Mobile Number (Required, 10 digits, max 16)
    const trimmedMobile = values.slMobileNo1.trim();
    if (!trimmedMobile)
    {
        errors.slMobileNo1 = "Mobile Number is required.";
    }
    else if (trimmedMobile.length > 16)
    {
        errors.slMobileNo1 = "Mobile Number cannot exceed 16 characters.";
    }
    else if (!MOBILE_REGEX.test(trimmedMobile))
    {
        errors.slMobileNo1 = "Please enter a valid 10-digit mobile number.";
    }

    // 4. Email (Required, valid email, max 256)
    const trimmedEmail = values.slEmail.trim();
    if (!trimmedEmail)
    {
        errors.slEmail = "Email is required.";
    }
    else if (trimmedEmail.length > 256)
    {
        errors.slEmail = "Email cannot exceed 256 characters.";
    }
    else if (!EMAIL_REGEX.test(trimmedEmail))
    {
        errors.slEmail = "Please enter a valid email address.";
    }

    // 5. Website (Required, max 128)
    const trimmedWebSite = values.slWebSite.trim();
    if (!trimmedWebSite)
    {
        errors.slWebSite = "Website is required.";
    }
    else if (trimmedWebSite.length > 128)
    {
        errors.slWebSite = "Website URL cannot exceed 128 characters.";
    }

    // 6. Address Line 1 (Required, max 60)
    const trimmedAddr1 = values.slAddress1.trim();
    if (!trimmedAddr1)
    {
        errors.slAddress1 = "Address Line 1 is required.";
    }
    else if (trimmedAddr1.length > 60)
    {
        errors.slAddress1 = "Address Line 1 cannot exceed 60 characters.";
    }

    // 7. Address Line 2 (Required, max 60)
    const trimmedAddr2 = values.slAddress2.trim();
    if (!trimmedAddr2)
    {
        errors.slAddress2 = "Address Line 2 is required.";
    }
    else if (trimmedAddr2.length > 60)
    {
        errors.slAddress2 = "Address Line 2 cannot exceed 60 characters.";
    }

    // 8. Address Line 3 (Required, max 60)
    const trimmedAddr3 = values.slAddress3.trim();
    if (!trimmedAddr3)
    {
        errors.slAddress3 = "Address Line 3 is required.";
    }
    else if (trimmedAddr3.length > 60)
    {
        errors.slAddress3 = "Address Line 3 cannot exceed 60 characters.";
    }

    // 9. City (Required, max 40)
    const trimmedCity = values.slCity.trim();
    if (!trimmedCity)
    {
        errors.slCity = "City is required.";
    }
    else if (trimmedCity.length > 40)
    {
        errors.slCity = "City cannot exceed 40 characters.";
    }

    // 10. PIN Code (Required, 6 digits)
    const trimmedPin = values.slPin.trim();
    if (!trimmedPin)
    {
        errors.slPin = "PIN Code is required.";
    }
    else if (trimmedPin.length > 6)
    {
        errors.slPin = "PIN code cannot exceed 6 characters.";
    }
    else if (!PIN_REGEX.test(trimmedPin))
    {
        errors.slPin = "PIN Code must be a valid 6-digit number.";
    }

    // 12. State (Required)
    if (values.slStateCode === null || values.slStateCode <= 0)
    {
        errors.slStateCode = "State is required.";
    }

    // 13. GSTIN (Required, 15 chars)
    const trimmedGstin = values.slGstin.trim().toUpperCase();
    if (!trimmedGstin)
    {
        errors.slGstin = "GSTIN is required.";
    }
    else if (trimmedGstin.length > 15)
    {
        errors.slGstin = "GSTIN cannot exceed 15 characters.";
    }
    else if (trimmedGstin.length < 15)
    {
        errors.slGstin = "GSTIN must be 15 characters.";
    }
    else if (!GSTIN_REGEX.test(trimmedGstin))
    {
        errors.slGstin = "Please enter a valid 15-character GSTIN (e.g. 24ABCDE1234F1Z5).";
    }

    // 12. PAN Number (Required, 10 chars)
    const trimmedPan = values.slPanNo.trim().toUpperCase();
    if (!trimmedPan)
    {
        errors.slPanNo = "PAN Number is required.";
    }
    else if (trimmedPan.length > 10)
    {
        errors.slPanNo = "PAN number cannot exceed 10 characters.";
    }
    else if (trimmedPan.length < 10)
    {
        errors.slPanNo = "PAN Number must be 10 characters.";
    }
    else if (!PAN_REGEX.test(trimmedPan))
    {
        errors.slPanNo = "Please enter a valid 10-character PAN (e.g. ABCDE1234F).";
    }

    // 13. Bank Account Number (Required, 9-16 digits)
    const trimmedAccountNo = values.slAccountNo.trim();
    if (!trimmedAccountNo)
    {
        errors.slAccountNo = "Account Number is required.";
    }
    else if (trimmedAccountNo.length > 16)
    {
        errors.slAccountNo = "Account Number cannot exceed 16 characters.";
    }
    else if (!ACCOUNT_NO_REGEX.test(trimmedAccountNo))
    {
        errors.slAccountNo = "Account Number must be between 9 and 16 digits.";
    }

    // 14. Bank IFSC Code (Required, 11 chars)
    const trimmedIfsc = values.slIfscCode.trim().toUpperCase();
    if (!trimmedIfsc)
    {
        errors.slIfscCode = "IFSC Code is required.";
    }
    else if (trimmedIfsc.length > 11)
    {
        errors.slIfscCode = "IFSC Code cannot exceed 11 characters.";
    }
    else if (trimmedIfsc.length < 11)
    {
        errors.slIfscCode = "IFSC Code must be 11 characters.";
    }
    else if (!IFSC_REGEX.test(trimmedIfsc))
    {
        errors.slIfscCode = "Please enter a valid 11-character IFSC code (e.g. SBIN0001234).";
    }

    // 15. Credit Limit (Required, non-negative number)
    const trimmedLimit = values.slSupplierCreditLimit.trim();
    if (!trimmedLimit)
    {
        errors.slSupplierCreditLimit = "Credit Limit is required.";
    }
    else if (Number.isNaN(Number(trimmedLimit)) || Number(trimmedLimit) < 0)
    {
        errors.slSupplierCreditLimit = "Credit Limit must be a valid non-negative number.";
    }

    // 16. Credit Days (Required, non-negative integer)
    const trimmedDays = values.slSupplierCreditDays.trim();
    if (!trimmedDays)
    {
        errors.slSupplierCreditDays = "Credit Days is required.";
    }
    else if (!/^\d+$/.test(trimmedDays) || Number.parseInt(trimmedDays, 10) < 0)
    {
        errors.slSupplierCreditDays = "Credit Days must be a valid non-negative integer.";
    }

    return errors;
}

export function hasValidationErrors(errors: SupplierFormErrors): boolean
{
    return Object.values(errors).some(Boolean);
}

/**
 * Maps dropdown lookup rows (Col1, Col2) to DropDownOptions.
 * If selectedCode is provided and not in the list, includes it as a fallback option.
 */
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
