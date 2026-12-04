import { useMemo, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { newRecordNavigationTarget } from "@/Application/Navigation/Index";
import {
    CheckBox,
    DropDown,
    TextBox,
    showOperationResult,
} from "@/Presentation/ModelComponents/AppControls";
import { errorOperationResult } from "@/Infrastructure/Api/OperationResult";
import { MenuRecordForm } from "@/Presentation/Pages/Shared/MenuRecordForm";
import { useRecordDraft } from "@/Presentation/Pages/Shared/UseRecordDraft";
import { useFormStatus } from "@/Presentation/Pages/Shared/UseFormStatus";
import type { MenuScreenProps } from "@/Presentation/Pages/Shared/MenuScreenProps";
import {
    INITIAL_CUSTOMER_FORM_VALUES,
    hasValidationErrors,
    mergeDropdownOptions,
    validateCustomer,
    type CustomerDetails,
    type CustomerFormErrors,
    type CustomerFormValues,
    type CustomerSavePayload,
} from "@/Domain/Sales/CustomerModel";
import {
    useActiveCustomerTypes,
    useCustomerDetails,
    useCustomerSave,
    useSystemStates,
} from "@/Application/Sales/UseCustomer";

function hasCustomerChanges(isNew: boolean, formValues: CustomerFormValues, details: CustomerDetails | null | undefined): boolean
{
    if (isNew)
    {
        return formValues.slName.trim() !== ""
            || formValues.slContactPerson.trim() !== ""
            || formValues.slMobileNo1.trim() !== ""
            || formValues.slEmail.trim() !== ""
            || formValues.slWebSite.trim() !== ""
            || formValues.slAddress1.trim() !== ""
            || formValues.slAddress2.trim() !== ""
            || formValues.slAddress3.trim() !== ""
            || formValues.slCity.trim() !== ""
            || formValues.slPin.trim() !== ""
            || formValues.slGstin.trim() !== ""
            || formValues.slPanNo.trim() !== ""
            || formValues.slAccountNo.trim() !== ""
            || formValues.slIfscCode.trim() !== ""
            || formValues.slCustomerTypeCode !== null
            || formValues.slStateCode !== null
            || formValues.slCustomerCreditLimit !== "0.00"
            || formValues.slCustomerCreditDays !== "0"
            || formValues.slIsSupplier !== false
            || formValues.slIsSmsEnabled !== false;
    }

    if (!details)
    {
        return false;
    }

    return formValues.slName !== (details.SL_Name ?? "")
        || formValues.slContactPerson !== (details.SL_Contact_Person ?? "")
        || formValues.slMobileNo1 !== (details.SL_Mobile_No1 ?? "")
        || formValues.slEmail !== (details.SL_Email ?? "")
        || formValues.slWebSite !== (details.SL_WebSite ?? "")
        || formValues.slAddress1 !== (details.SL_Address1 ?? "")
        || formValues.slAddress2 !== (details.SL_Address2 ?? "")
        || formValues.slAddress3 !== (details.SL_Address3 ?? "")
        || formValues.slCity !== (details.SL_City ?? "")
        || formValues.slPin !== (details.SL_PIN ?? "")
        || formValues.slStateCode !== (details.SL_State_Code ?? null)
        || formValues.slGstin !== (details.SL_GSTIN ?? "")
        || formValues.slPanNo !== (details.SL_PAN_No ?? "")
        || formValues.slAccountNo !== (details.SL_Account_No ?? "")
        || formValues.slIfscCode !== (details.SL_IFSC_Code ?? "")
        || formValues.slCustomerTypeCode !== (details.SL_Customer_Type_Code ?? null)
        || formValues.slCustomerCreditLimit !== (details.SL_Customer_Credit_Limit !== null && details.SL_Customer_Credit_Limit !== undefined ? String(details.SL_Customer_Credit_Limit) : "0.00")
        || formValues.slCustomerCreditDays !== (details.SL_Customer_Credit_Days !== null && details.SL_Customer_Credit_Days !== undefined ? String(details.SL_Customer_Credit_Days) : "0")
        || formValues.slIsSupplier !== Boolean(details.SL_Is_Supplier)
        || formValues.slIsSmsEnabled !== Boolean(details.SL_Is_SMS_Enabled)
        || formValues.slIsActive !== Boolean(details.SL_Is_Active);
}

/**
 * Customer Master screen (`010509`).
 * Handles creating new customers and updating existing ones.
 */
export function CustomerPage({ menu, record }: MenuScreenProps): React.JSX.Element
{
    const navigate = useNavigate();
    const [ searchParams ] = useSearchParams();
    const rawKey = record?.key
        ?? searchParams.get("QString1")
        ?? searchParams.get("QString")
        ?? searchParams.get("qString1");
    const parsedKey = Number.parseInt(rawKey ?? "0", 10);
    const isNew = Number.isNaN(parsedKey) || parsedKey === 0;
    const slId = isNew ? 0 : parsedKey;

    const detailsQuery = useCustomerDetails(slId);
    const saveMutation = useCustomerSave();
    const activeCustomerTypesQuery = useActiveCustomerTypes();
    const statesQuery = useSystemStates();

    const recordDetails = detailsQuery.data?.details;
    const formSource = useMemo(() =>
    {
        const details = recordDetails;
        const values: CustomerFormValues = isNew || !details ? INITIAL_CUSTOMER_FORM_VALUES : {
            slId: details.SL_ID ?? slId,
            slName: details.SL_Name ?? "",
            slContactPerson: details.SL_Contact_Person ?? "",
            slMobileNo1: details.SL_Mobile_No1 ?? "",
            slEmail: details.SL_Email ?? "",
            slWebSite: details.SL_WebSite ?? "",
            slAddress1: details.SL_Address1 ?? "",
            slAddress2: details.SL_Address2 ?? "",
            slAddress3: details.SL_Address3 ?? "",
            slCity: details.SL_City ?? "",
            slPin: details.SL_PIN ?? "",
            slStateCode: details.SL_State_Code ?? null,
            slGstin: details.SL_GSTIN ?? "",
            slPanNo: details.SL_PAN_No ?? "",
            slAccountNo: details.SL_Account_No ?? "",
            slIfscCode: details.SL_IFSC_Code ?? "",
            slCustomerTypeCode: details.SL_Customer_Type_Code ?? null,
            slCustomerCreditLimit: details.SL_Customer_Credit_Limit !== null && details.SL_Customer_Credit_Limit !== undefined
                ? String(details.SL_Customer_Credit_Limit)
                : "0.00",
            slCustomerCreditDays: details.SL_Customer_Credit_Days !== null && details.SL_Customer_Credit_Days !== undefined
                ? String(details.SL_Customer_Credit_Days)
                : "0",
            slIsSupplier: Boolean(details.SL_Is_Supplier),
            slIsSmsEnabled: Boolean(details.SL_Is_SMS_Enabled),
            slIsActive: Boolean(details.SL_Is_Active),
        };
        return { values };
    }, [ isNew, slId, recordDetails ]);
    const [ formValues, setFormValues ] = useRecordDraft(formSource, formSource.values);
    const [ formErrors, setFormErrors ] = useRecordDraft<CustomerFormErrors>(formSource, {});
    const touched = useRef<WeakMap<typeof formSource, Set<keyof CustomerFormValues>> | null>(null);
    const submittedSource = useRef<typeof formSource | null>(null);

    // Merge active lookup options with the current record value if needed
    const customerTypeOptions = useMemo(() =>
    {
        return mergeDropdownOptions(activeCustomerTypesQuery.data ?? [], formValues.slCustomerTypeCode);
    }, [ activeCustomerTypesQuery.data, formValues.slCustomerTypeCode ]);

    const stateOptions = useMemo(() =>
    {
        return mergeDropdownOptions(statesQuery.data ?? [], formValues.slStateCode);
    }, [ statesQuery.data, formValues.slStateCode ]);

    // Determine the active toolbar action
    const recordActionCode = record?.actionCode;
    const activeActionCode = useMemo(() =>
    {
        if (recordActionCode)
        {
            return recordActionCode;
        }
        if (isNew)
        {
            const newAction = menu.actions.find((action) => action.route.includes("QString1=0") || action.name.toLocaleLowerCase() === "new");
            return newAction?.code ?? null;
        }
        const editAction = menu.actions.find((action) =>
            action.route.includes(`QString1=${slId}`)
            || action.route.toLowerCase().includes("edit")
            || action.name.toLocaleLowerCase() === "edit",
        );
        return editAction?.code ?? null;
    }, [ menu.actions, recordActionCode, isNew, slId ]);

    // Check if form values differ from initial or loaded record state
    const isChanged = hasCustomerChanges(isNew, formValues, recordDetails);

    const handleFieldChange = (key: keyof CustomerFormValues, value: unknown): void =>
    {
        const updated = { ...formValues, [key]: value };
        if (key === "slGstin")
        {
            const upper = String(value).toUpperCase();
            if (upper.length >= 12 && (!formValues.slPanNo || formValues.slPanNo === formValues.slGstin.slice(2, 12)))
            {
                updated.slPanNo = upper.slice(2, 12);
            }
        }
        setFormValues(updated);
        if (submittedSource.current === formSource || touched.current?.get(formSource)?.has(key))
        {
            const validation = validateCustomer(updated);
            setFormErrors((prevErr) => ({ ...prevErr, [key]: validation[key as keyof CustomerFormErrors] }));
        }
    };

    const handleFieldBlur = (key: keyof CustomerFormValues): void =>
    {
        const touchedByRecord = touched.current ??= new WeakMap();
        const fields = touchedByRecord.get(formSource) ?? new Set<keyof CustomerFormValues>();
        fields.add(key);
        touchedByRecord.set(formSource, fields);
        const validation = validateCustomer(formValues);
        setFormErrors((prevErr) => ({ ...prevErr, [key]: validation[key as keyof CustomerFormErrors] }));
    };

    const handleCustomerTypeChange = (value: string | number | null): void =>
    {
        const numeric = typeof value === "number" ? value : typeof value === "string" ? Number.parseInt(value, 10) : null;
        handleFieldChange("slCustomerTypeCode", Number.isNaN(numeric) ? null : numeric);
    };

    const handleStateChange = (value: string | number | null): void =>
    {
        const numeric = typeof value === "number" ? value : typeof value === "string" ? Number.parseInt(value, 10) : null;
        handleFieldChange("slStateCode", Number.isNaN(numeric) ? null : numeric);
    };

    // Form submission
    const handleSubmit = async (e: React.FormEvent): Promise<void> =>
    {
        e.preventDefault();
        submittedSource.current = formSource;

        const validationErrors = validateCustomer(formValues);
        setFormErrors(validationErrors);

        if (hasValidationErrors(validationErrors))
        {
            const errorKeys = Object.keys(validationErrors) as (keyof CustomerFormErrors)[];
            const firstErrorKey = errorKeys.find((key) => Boolean(validationErrors[key]));

            const keyToIdMap: Partial<Record<keyof CustomerFormErrors, string>> = {
                slCustomerTypeCode: "customer-type-dropdown",
                slName: "customer-name-input",
                slContactPerson: "customer-contact-person-input",
                slMobileNo1: "customer-mobile-input",
                slEmail: "customer-email-input",
                slWebSite: "customer-website-input",
                slAddress1: "customer-address1-input",
                slAddress2: "customer-address2-input",
                slAddress3: "customer-address3-input",
                slCity: "customer-city-input",
                slPin: "customer-pin-input",
                slStateCode: "customer-state-dropdown",
                slGstin: "customer-gstin-input",
                slPanNo: "customer-pan-input",
                slAccountNo: "customer-account-no-input",
                slIfscCode: "customer-ifsc-input",
                slCustomerCreditLimit: "customer-credit-limit-input",
                slCustomerCreditDays: "customer-credit-days-input",
            };

            if (firstErrorKey && keyToIdMap[firstErrorKey])
            {
                const el = document.getElementById(keyToIdMap[firstErrorKey]!);
                el?.focus();
            }

            return;
        }

        const payload: CustomerSavePayload = {
            SL_ID: slId,
            SL_Name: formValues.slName.trim(),
            SL_City: formValues.slCity.trim(),
            SL_Is_Supplier: formValues.slIsSupplier,
            SL_State_Code: formValues.slStateCode ?? 0,
            SL_Is_Active: isNew ? true : formValues.slIsActive,
            SL_Contact_Person: formValues.slContactPerson.trim(),
            SL_Email: formValues.slEmail.trim(),
            SL_Mobile_No1: formValues.slMobileNo1.trim(),
            SL_Address1: formValues.slAddress1.trim(),
            SL_Address2: formValues.slAddress2.trim(),
            SL_Address3: formValues.slAddress3.trim(),
            SL_PIN: formValues.slPin.trim(),
            SL_WebSite: formValues.slWebSite.trim(),
            SL_GSTIN: formValues.slGstin.trim().toUpperCase(),
            SL_PAN_No: formValues.slPanNo.trim().toUpperCase(),
            SL_IFSC_Code: formValues.slIfscCode.trim().toUpperCase(),
            SL_Account_No: formValues.slAccountNo.trim(),
            SL_Is_SMS_Enabled: formValues.slIsSmsEnabled,
            SL_Customer_Type_Code: formValues.slCustomerTypeCode ?? 0,
            SL_Customer_Credit_Limit: Number(formValues.slCustomerCreditLimit) || 0,
            SL_Customer_Credit_Days: Number(formValues.slCustomerCreditDays) || 0,
        };

        try
        {
            const result = await saveMutation.mutateAsync(payload);
            markSaved();
            await showOperationResult(result);

            if (isNew)
            {
                clearSaved();
                setFormValues(INITIAL_CUSTOMER_FORM_VALUES);
                setFormErrors({});
                touched.current?.delete(formSource);
                if (submittedSource.current === formSource) submittedSource.current = null;
                document.getElementById("customer-type-dropdown")?.focus();
            }
            else
            {
                // Open a blank New form; the edited key leaves the route so the next Save creates a record.
                const target = newRecordNavigationTarget(menu.actions);
                if (target) void navigate(target, { replace: true });
                else await detailsQuery.refetch();
                setFormErrors({});
                touched.current?.delete(formSource);
                if (submittedSource.current === formSource) submittedSource.current = null;
            }
        }
        catch (error)
        {
            const result = errorOperationResult(error);
            await showOperationResult(result);
        }
    };

    const { status, markSaved, clearSaved } = useFormStatus(slId, formValues, isChanged);

    const reset = (): void =>
    {
        if (isNew) clearSaved();
        setFormValues(formSource.values);
        setFormErrors({});
        touched.current?.delete(formSource);
        if (submittedSource.current === formSource) submittedSource.current = null;
        document.getElementById("customer-type-dropdown")?.focus();
    };


    const fields = { formValues, formErrors, saving: saveMutation.isPending, handleFieldChange, handleFieldBlur };

    return (
        <MenuRecordForm menu={menu} activeActionCode={activeActionCode} title={isNew ? "New Customer" : "Edit Customer"} wide
            loading={!isNew && detailsQuery.isPending} loadError={!isNew ? detailsQuery.error?.message : undefined}
            isNew={isNew} changed={isChanged} saving={saveMutation.isPending} status={status} onSubmit={handleSubmit} onReset={reset}>
            <CustomerContactFields {...fields} isNew={isNew} customerTypeOptions={customerTypeOptions}
                loadingTypes={activeCustomerTypesQuery.isPending} handleCustomerTypeChange={handleCustomerTypeChange} />
            <CustomerAddressFields {...fields} stateOptions={stateOptions} loadingStates={statesQuery.isPending}
                handleStateChange={handleStateChange} />
            <CustomerCreditFields {...fields} />

            <h3 className="menu-record-form__section-title">Status & Preferences</h3>
            <div className="menu-record-form__checks">
                <CheckBox
                    label="Is Supplier"
                    name="SL_Is_Supplier"
                    checked={formValues.slIsSupplier}
                    disabled={saveMutation.isPending}
                    onChange={(val) => { handleFieldChange("slIsSupplier", val); }}
                />
                <CheckBox
                    label="SMS Enabled"
                    name="SL_Is_SMS_Enabled"
                    checked={formValues.slIsSmsEnabled}
                    disabled={saveMutation.isPending}
                    onChange={(val) => { handleFieldChange("slIsSmsEnabled", val); }}
                />
                <CheckBox
                    label="Is Active"
                    name="SL_Is_Active"
                    checked={isNew ? true : formValues.slIsActive}
                    disabled={isNew || saveMutation.isPending}
                    onChange={(val) => { handleFieldChange("slIsActive", val); }}
                />
            </div>

        </MenuRecordForm>
    );
}

interface CustomerFieldProps
{
    readonly formValues: CustomerFormValues;
    readonly formErrors: CustomerFormErrors;
    readonly saving: boolean;
    readonly handleFieldChange: (key: keyof CustomerFormValues, value: string | number | boolean | null) => void;
    readonly handleFieldBlur: (key: keyof CustomerFormValues) => void;
}

function CustomerContactFields({ formValues, formErrors, saving, handleFieldChange, handleFieldBlur,
    isNew, customerTypeOptions, loadingTypes, handleCustomerTypeChange }: CustomerFieldProps & {
    readonly isNew: boolean;
    readonly customerTypeOptions: ReturnType<typeof mergeDropdownOptions>;
    readonly loadingTypes: boolean;
    readonly handleCustomerTypeChange: (value: string | number | null) => void;
}): React.JSX.Element
{
    return <>
        <h3 className="menu-record-form__section-title">Basic & Contact Details</h3>
        <div className="menu-record-form__grid">
            <div className="menu-record-form__field">
                <DropDown
                    id="customer-type-dropdown"
                    label="Customer Type"
                    options={customerTypeOptions}
                    value={formValues.slCustomerTypeCode}
                    error={formErrors.slCustomerTypeCode}
                    disabled={saving || loadingTypes}
                    onBlur={() => { handleFieldBlur("slCustomerTypeCode"); }}
                    onChange={handleCustomerTypeChange}
                />
            </div>
            <div className="menu-record-form__field menu-record-form__field--col-3">
                <TextBox
                    autoFocus={isNew}
                    id="customer-name-input"
                    name="SL_Name"
                    label="Customer Name"
                    maxLength={60}
                    required
                    showRequiredMark
                    value={formValues.slName}
                    error={formErrors.slName}
                    disabled={saving}
                    onBlur={() => { handleFieldBlur("slName"); }}
                    onChange={(val) => { handleFieldChange("slName", val); }}
                />
            </div>
            <div className="menu-record-form__field">
                <TextBox
                    id="customer-contact-person-input"
                    name="SL_Contact_Person"
                    label="Contact Person"
                    maxLength={60}
                    required
                    showRequiredMark
                    value={formValues.slContactPerson}
                    error={formErrors.slContactPerson}
                    disabled={saving}
                    onBlur={() => { handleFieldBlur("slContactPerson"); }}
                    onChange={(val) => { handleFieldChange("slContactPerson", val); }}
                />
            </div>
            <div className="menu-record-form__field">
                <TextBox
                    id="customer-mobile-input"
                    name="SL_Mobile_No1"
                    label="Mobile Number"
                    maxLength={16}
                    required
                    showRequiredMark
                    value={formValues.slMobileNo1}
                    error={formErrors.slMobileNo1}
                    disabled={saving}
                    onBlur={() => { handleFieldBlur("slMobileNo1"); }}
                    onChange={(val) => { handleFieldChange("slMobileNo1", val); }}
                />
            </div>
            <div className="menu-record-form__field">
                <TextBox
                    id="customer-email-input"
                    name="SL_Email"
                    label="Email"
                    maxLength={256}
                    required
                    showRequiredMark
                    value={formValues.slEmail}
                    error={formErrors.slEmail}
                    disabled={saving}
                    onBlur={() => { handleFieldBlur("slEmail"); }}
                    onChange={(val) => { handleFieldChange("slEmail", val); }}
                />
            </div>
            <div className="menu-record-form__field">
                <TextBox
                    id="customer-website-input"
                    name="SL_WebSite"
                    label="Website"
                    maxLength={128}
                    required
                    showRequiredMark
                    value={formValues.slWebSite}
                    error={formErrors.slWebSite}
                    disabled={saving}
                    onBlur={() => { handleFieldBlur("slWebSite"); }}
                    onChange={(val) => { handleFieldChange("slWebSite", val); }}
                />
            </div>
        </div>
    </>;
}

function CustomerAddressFields({ formValues, formErrors, saving, handleFieldChange, handleFieldBlur,
    stateOptions, loadingStates, handleStateChange }: CustomerFieldProps & {
    readonly stateOptions: ReturnType<typeof mergeDropdownOptions>;
    readonly loadingStates: boolean;
    readonly handleStateChange: (value: string | number | null) => void;
}): React.JSX.Element
{
    return <>
        <h3 className="menu-record-form__section-title">Address & Location</h3>
        <div className="menu-record-form__grid">
            <div className="menu-record-form__field menu-record-form__field--col-2">
                <TextBox
                    id="customer-address1-input"
                    name="SL_Address1"
                    label="Address Line 1"
                    maxLength={60}
                    required
                    showRequiredMark
                    value={formValues.slAddress1}
                    error={formErrors.slAddress1}
                    disabled={saving}
                    onBlur={() => { handleFieldBlur("slAddress1"); }}
                    onChange={(val) => { handleFieldChange("slAddress1", val); }}
                />
            </div>
            <div className="menu-record-form__field menu-record-form__field--col-2">
                <TextBox
                    id="customer-address2-input"
                    name="SL_Address2"
                    label="Address Line 2"
                    maxLength={60}
                    required
                    showRequiredMark
                    value={formValues.slAddress2}
                    error={formErrors.slAddress2}
                    disabled={saving}
                    onBlur={() => { handleFieldBlur("slAddress2"); }}
                    onChange={(val) => { handleFieldChange("slAddress2", val); }}
                />
            </div>
            <div className="menu-record-form__field">
                <TextBox
                    id="customer-address3-input"
                    name="SL_Address3"
                    label="Address Line 3"
                    maxLength={60}
                    required
                    showRequiredMark
                    value={formValues.slAddress3}
                    error={formErrors.slAddress3}
                    disabled={saving}
                    onBlur={() => { handleFieldBlur("slAddress3"); }}
                    onChange={(val) => { handleFieldChange("slAddress3", val); }}
                />
            </div>
            <div className="menu-record-form__field">
                <TextBox
                    id="customer-city-input"
                    name="SL_City"
                    label="City"
                    maxLength={40}
                    required
                    showRequiredMark
                    value={formValues.slCity}
                    error={formErrors.slCity}
                    disabled={saving}
                    onBlur={() => { handleFieldBlur("slCity"); }}
                    onChange={(val) => { handleFieldChange("slCity", val); }}
                />
            </div>
            <div className="menu-record-form__field">
                <TextBox
                    id="customer-pin-input"
                    name="SL_PIN"
                    label="PIN Code"
                    maxLength={6}
                    required
                    showRequiredMark
                    value={formValues.slPin}
                    error={formErrors.slPin}
                    disabled={saving}
                    onBlur={() => { handleFieldBlur("slPin"); }}
                    onChange={(val) => { handleFieldChange("slPin", val); }}
                />
            </div>
            <div className="menu-record-form__field">
                <DropDown
                    id="customer-state-dropdown"
                    label="State"
                    options={stateOptions}
                    value={formValues.slStateCode}
                    error={formErrors.slStateCode}
                    disabled={saving || loadingStates}
                    onBlur={() => { handleFieldBlur("slStateCode"); }}
                    onChange={handleStateChange}
                />
            </div>
        </div>
    </>;
}

function CustomerCreditFields({ formValues, formErrors, saving, handleFieldChange, handleFieldBlur }: CustomerFieldProps): React.JSX.Element
{
    return <>
        <h3 className="menu-record-form__section-title">Tax, Banking & Credit Terms</h3>
        <div className="menu-record-form__grid">
            <div className="menu-record-form__field">
                <TextBox
                    id="customer-gstin-input"
                    name="SL_GSTIN"
                    label="GSTIN"
                    maxLength={15}
                    required
                    showRequiredMark
                    value={formValues.slGstin}
                    error={formErrors.slGstin}
                    disabled={saving}
                    onBlur={() => { handleFieldBlur("slGstin"); }}
                    onChange={(val) => { handleFieldChange("slGstin", val.toUpperCase()); }}
                />
            </div>
            <div className="menu-record-form__field">
                <TextBox
                    id="customer-pan-input"
                    name="SL_PAN_No"
                    label="PAN Number"
                    maxLength={10}
                    required
                    showRequiredMark
                    value={formValues.slPanNo}
                    error={formErrors.slPanNo}
                    disabled={saving}
                    onBlur={() => { handleFieldBlur("slPanNo"); }}
                    onChange={(val) => { handleFieldChange("slPanNo", val.toUpperCase()); }}
                />
            </div>
            <div className="menu-record-form__field">
                <TextBox
                    id="customer-account-no-input"
                    name="SL_Account_No"
                    label="Bank Account Number"
                    maxLength={16}
                    required
                    showRequiredMark
                    value={formValues.slAccountNo}
                    error={formErrors.slAccountNo}
                    disabled={saving}
                    onBlur={() => { handleFieldBlur("slAccountNo"); }}
                    onChange={(val) => { handleFieldChange("slAccountNo", val); }}
                />
            </div>
            <div className="menu-record-form__field">
                <TextBox
                    id="customer-ifsc-input"
                    name="SL_IFSC_Code"
                    label="Bank IFSC Code"
                    maxLength={11}
                    required
                    showRequiredMark
                    value={formValues.slIfscCode}
                    error={formErrors.slIfscCode}
                    disabled={saving}
                    onBlur={() => { handleFieldBlur("slIfscCode"); }}
                    onChange={(val) => { handleFieldChange("slIfscCode", val.toUpperCase()); }}
                />
            </div>
            <div className="menu-record-form__field menu-record-form__field--col-2">
                <TextBox
                    id="customer-credit-limit-input"
                    name="SL_Customer_Credit_Limit"
                    label="Credit Limit"
                    maxLength={15}
                    required
                    showRequiredMark
                    value={formValues.slCustomerCreditLimit}
                    error={formErrors.slCustomerCreditLimit}
                    disabled={saving}
                    onBlur={() => { handleFieldBlur("slCustomerCreditLimit"); }}
                    onChange={(val) => { handleFieldChange("slCustomerCreditLimit", val); }}
                />
            </div>
            <div className="menu-record-form__field menu-record-form__field--col-2">
                <TextBox
                    id="customer-credit-days-input"
                    name="SL_Customer_Credit_Days"
                    label="Credit Days"
                    maxLength={5}
                    required
                    showRequiredMark
                    value={formValues.slCustomerCreditDays}
                    error={formErrors.slCustomerCreditDays}
                    disabled={saving}
                    onBlur={() => { handleFieldBlur("slCustomerCreditDays"); }}
                    onChange={(val) => { handleFieldChange("slCustomerCreditDays", val); }}
                />
            </div>
        </div>
    </>;
}
