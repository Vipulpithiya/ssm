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
    INITIAL_SUPPLIER_FORM_VALUES,
    hasValidationErrors,
    mergeDropdownOptions,
    validateSupplier,
    type SupplierDetails,
    type SupplierFormErrors,
    type SupplierFormValues,
    type SupplierSavePayload,
} from "@/Domain/Purchase/SupplierModel";
import {
    useActiveSupplierTypes,
    useSupplierDetails,
    useSupplierSave,
    useSystemStates,
} from "@/Application/Purchase/UseSupplier";

function hasSupplierChanges(isNew: boolean, formValues: SupplierFormValues, details: SupplierDetails | null | undefined): boolean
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
            || formValues.slStateCode !== null
            || formValues.slGstin.trim() !== ""
            || formValues.slPanNo.trim() !== ""
            || formValues.slAccountNo.trim() !== ""
            || formValues.slIfscCode.trim() !== ""
            || formValues.slSupplierTypeCode !== null
            || (formValues.slSupplierCreditLimit.trim() !== "" && formValues.slSupplierCreditLimit.trim() !== "0" && formValues.slSupplierCreditLimit.trim() !== "0.00")
            || (formValues.slSupplierCreditDays.trim() !== "" && formValues.slSupplierCreditDays.trim() !== "0")
            || formValues.slIsCustomer !== false
            || formValues.slIsSmsEnabled !== false;
    }

    if (!details)
    {
        return false;
    }

    const initialLimit = details.SL_Supplier_Credit_Limit !== null && details.SL_Supplier_Credit_Limit !== undefined
        ? String(details.SL_Supplier_Credit_Limit)
        : "0.00";
    const initialDays = details.SL_Supplier_Credit_Days !== null && details.SL_Supplier_Credit_Days !== undefined
        ? String(details.SL_Supplier_Credit_Days)
        : "0";

    return formValues.slName.trim() !== (details.SL_Name ?? "").trim()
        || formValues.slContactPerson.trim() !== (details.SL_Contact_Person ?? "").trim()
        || formValues.slMobileNo1.trim() !== (details.SL_Mobile_No1 ?? "").trim()
        || formValues.slEmail.trim() !== (details.SL_Email ?? "").trim()
        || formValues.slWebSite.trim() !== (details.SL_WebSite ?? "").trim()
        || formValues.slAddress1.trim() !== (details.SL_Address1 ?? "").trim()
        || formValues.slAddress2.trim() !== (details.SL_Address2 ?? "").trim()
        || formValues.slAddress3.trim() !== (details.SL_Address3 ?? "").trim()
        || formValues.slCity.trim() !== (details.SL_City ?? "").trim()
        || formValues.slPin.trim() !== (details.SL_PIN ?? "").trim()
        || formValues.slStateCode !== (details.SL_State_Code ?? null)
        || formValues.slGstin.trim() !== (details.SL_GSTIN ?? "").trim()
        || formValues.slPanNo.trim() !== (details.SL_PAN_No ?? "").trim()
        || formValues.slAccountNo.trim() !== (details.SL_Account_No ?? "").trim()
        || formValues.slIfscCode.trim() !== (details.SL_IFSC_Code ?? "").trim()
        || formValues.slSupplierTypeCode !== (details.SL_Supplier_Type_Code ?? null)
        || formValues.slSupplierCreditLimit.trim() !== initialLimit.trim()
        || formValues.slSupplierCreditDays.trim() !== initialDays.trim()
        || formValues.slIsCustomer !== Boolean(details.SL_Is_Customer)
        || formValues.slIsSmsEnabled !== Boolean(details.SL_Is_SMS_Enabled)
        || formValues.slIsActive !== Boolean(details.SL_Is_Active);
}

/**
 * Supplier Master screen (`010309`).
 * Handles creating new suppliers and updating existing ones.
 */
export function SupplierPage({ menu, record }: MenuScreenProps): React.JSX.Element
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

    const detailsQuery = useSupplierDetails(slId);
    const saveMutation = useSupplierSave();
    const activeSupplierTypesQuery = useActiveSupplierTypes();
    const statesQuery = useSystemStates();

    const recordDetails = detailsQuery.data?.details;
    const formSource = useMemo(() =>
    {
        const details = recordDetails;
        const values: SupplierFormValues = isNew || !details ? INITIAL_SUPPLIER_FORM_VALUES : {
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
            slSupplierTypeCode: details.SL_Supplier_Type_Code ?? null,
            slSupplierCreditLimit: details.SL_Supplier_Credit_Limit !== null && details.SL_Supplier_Credit_Limit !== undefined
                ? String(details.SL_Supplier_Credit_Limit)
                : "0.00",
            slSupplierCreditDays: details.SL_Supplier_Credit_Days !== null && details.SL_Supplier_Credit_Days !== undefined
                ? String(details.SL_Supplier_Credit_Days)
                : "0",
            slIsCustomer: Boolean(details.SL_Is_Customer),
            slIsSmsEnabled: Boolean(details.SL_Is_SMS_Enabled),
            slIsActive: Boolean(details.SL_Is_Active),
        };
        return { values };
    }, [ isNew, slId, recordDetails ]);
    const [ formValues, setFormValues ] = useRecordDraft(formSource, formSource.values);
    const [ formErrors, setFormErrors ] = useRecordDraft<SupplierFormErrors>(formSource, {});
    const touched = useRef<WeakMap<typeof formSource, Set<keyof SupplierFormValues>> | null>(null);
    const submittedSource = useRef<typeof formSource | null>(null);

    // Merge active lookup options with the current record value if needed
    const supplierTypeOptions = useMemo(() =>
    {
        return mergeDropdownOptions(activeSupplierTypesQuery.data ?? [], formValues.slSupplierTypeCode);
    }, [ activeSupplierTypesQuery.data, formValues.slSupplierTypeCode ]);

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
    const isChanged = hasSupplierChanges(isNew, formValues, recordDetails);

    const handleFieldChange = (key: keyof SupplierFormValues, value: unknown): void =>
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
            const validation = validateSupplier(updated);
            setFormErrors((prevErr) => ({ ...prevErr, [key]: validation[key as keyof SupplierFormErrors] }));
        }
    };

    const handleFieldBlur = (key: keyof SupplierFormValues): void =>
    {
        const touchedByRecord = touched.current ??= new WeakMap();
        const fields = touchedByRecord.get(formSource) ?? new Set<keyof SupplierFormValues>();
        fields.add(key);
        touchedByRecord.set(formSource, fields);
        const validation = validateSupplier(formValues);
        setFormErrors((prevErr) => ({ ...prevErr, [key]: validation[key as keyof SupplierFormErrors] }));
    };

    const handleStateChange = (value: string | number | null): void =>
    {
        const numeric = typeof value === "number" ? value : typeof value === "string" ? Number.parseInt(value, 10) : null;
        handleFieldChange("slStateCode", Number.isNaN(numeric) ? null : numeric);
    };

    const handleSupplierTypeChange = (value: string | number | null): void =>
    {
        const numeric = typeof value === "number" ? value : typeof value === "string" ? Number.parseInt(value, 10) : null;
        handleFieldChange("slSupplierTypeCode", Number.isNaN(numeric) ? null : numeric);
    };

    const { status, markSaved, clearSaved } = useFormStatus(slId, formValues, isChanged);

    const reset = (): void =>
    {
        if (isNew) clearSaved();
        setFormValues(formSource.values);
        setFormErrors({});
        touched.current?.delete(formSource);
        if (submittedSource.current === formSource) submittedSource.current = null;
        document.getElementById("supplier-name-input")?.focus();
    };

    const handleSubmit = async (event?: React.FormEvent): Promise<void> =>
    {
        if (event)
        {
            event.preventDefault();
        }

        if (!isChanged)
        {
            return;
        }

        submittedSource.current = formSource;
        const validation = validateSupplier(formValues);
        setFormErrors(validation);

        if (hasValidationErrors(validation))
        {
            const fieldOrder: Array<{ key: keyof SupplierFormErrors; id: string }> = [
                { key: "slSupplierTypeCode", id: "supplier-type-dropdown" },
                { key: "slName", id: "supplier-name-input" },
                { key: "slContactPerson", id: "supplier-contact-person-input" },
                { key: "slMobileNo1", id: "supplier-mobile-input" },
                { key: "slEmail", id: "supplier-email-input" },
                { key: "slWebSite", id: "supplier-website-input" },
                { key: "slAddress1", id: "supplier-address1-input" },
                { key: "slAddress2", id: "supplier-address2-input" },
                { key: "slAddress3", id: "supplier-address3-input" },
                { key: "slCity", id: "supplier-city-input" },
                { key: "slPin", id: "supplier-pin-input" },
                { key: "slStateCode", id: "supplier-state-dropdown" },
                { key: "slGstin", id: "supplier-gstin-input" },
                { key: "slPanNo", id: "supplier-pan-input" },
                { key: "slAccountNo", id: "supplier-account-no-input" },
                { key: "slIfscCode", id: "supplier-ifsc-input" },
                { key: "slSupplierCreditLimit", id: "supplier-credit-limit-input" },
                { key: "slSupplierCreditDays", id: "supplier-credit-days-input" },
            ];
            const firstInvalid = fieldOrder.find((item) => validation[item.key]);
            if (firstInvalid)
            {
                document.getElementById(firstInvalid.id)?.focus();
            }
            return;
        }

        try
        {
            const creditLimit = Number(formValues.slSupplierCreditLimit.trim());
            const creditDays = Number.parseInt(formValues.slSupplierCreditDays.trim(), 10);

            const payload: SupplierSavePayload = {
                SL_ID: slId,
                SL_Name: formValues.slName.trim(),
                SL_City: formValues.slCity.trim(),
                SL_Is_Customer: formValues.slIsCustomer,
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
                SL_Supplier_Type_Code: formValues.slSupplierTypeCode ?? 0,
                SL_Supplier_Credit_Limit: Number.isNaN(creditLimit) ? 0 : creditLimit,
                SL_Supplier_Credit_Days: Number.isNaN(creditDays) ? 0 : creditDays,
            };

            const result = await saveMutation.mutateAsync(payload);
            markSaved();
            await showOperationResult(result);

            if (isNew)
            {
                clearSaved();
                setFormValues(INITIAL_SUPPLIER_FORM_VALUES);
                setFormErrors({});
                touched.current?.delete(formSource);
                if (submittedSource.current === formSource) submittedSource.current = null;
                document.getElementById("supplier-name-input")?.focus();
            }
            else
            {
                // Open a blank New form; the edited key leaves the route so the next Save creates a record.
                const target = newRecordNavigationTarget(menu.actions);
                if (target) void navigate(target, { replace: true });
                else await detailsQuery.refetch();
            }
        }
        catch (error)
        {
            await showOperationResult(errorOperationResult(error));
        }
    };


    const fields = { formValues, formErrors, saving: saveMutation.isPending, handleFieldChange, handleFieldBlur };

    return (
        <MenuRecordForm menu={menu} activeActionCode={activeActionCode} title={isNew ? "New Supplier" : "Edit Supplier"} wide
            loading={!isNew && detailsQuery.isPending} loadError={!isNew ? detailsQuery.error?.message : undefined}
            isNew={isNew} changed={isChanged} saving={saveMutation.isPending} status={status} onSubmit={handleSubmit} onReset={reset}>
            <SupplierContactFields {...fields} isNew={isNew} supplierTypeOptions={supplierTypeOptions}
                loadingTypes={activeSupplierTypesQuery.isPending} handleSupplierTypeChange={handleSupplierTypeChange} />
            <SupplierAddressFields {...fields} stateOptions={stateOptions} loadingStates={statesQuery.isPending}
                handleStateChange={handleStateChange} />
            <SupplierCreditFields {...fields} />

            <h3 className="menu-record-form__section-title">Status & Preferences</h3>
            <div className="menu-record-form__checks">
                <CheckBox
                    label="Is Customer"
                    name="SL_Is_Customer"
                    checked={formValues.slIsCustomer}
                    disabled={saveMutation.isPending}
                    onChange={(val) => { handleFieldChange("slIsCustomer", val); }}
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

interface SupplierFieldProps
{
    readonly formValues: SupplierFormValues;
    readonly formErrors: SupplierFormErrors;
    readonly saving: boolean;
    readonly handleFieldChange: (key: keyof SupplierFormValues, value: string | number | boolean | null) => void;
    readonly handleFieldBlur: (key: keyof SupplierFormValues) => void;
}

function SupplierContactFields({ formValues, formErrors, saving, handleFieldChange, handleFieldBlur,
    isNew, supplierTypeOptions, loadingTypes, handleSupplierTypeChange }: SupplierFieldProps & {
    readonly isNew: boolean;
    readonly supplierTypeOptions: ReturnType<typeof mergeDropdownOptions>;
    readonly loadingTypes: boolean;
    readonly handleSupplierTypeChange: (value: string | number | null) => void;
}): React.JSX.Element
{
    return <>
        <h3 className="menu-record-form__section-title">Basic & Contact Details</h3>
        <div className="menu-record-form__grid">
            <div className="menu-record-form__field">
                <DropDown
                    id="supplier-type-dropdown"
                    label="Supplier Type"
                    options={supplierTypeOptions}
                    value={formValues.slSupplierTypeCode}
                    error={formErrors.slSupplierTypeCode}
                    disabled={saving || loadingTypes}
                    onBlur={() => { handleFieldBlur("slSupplierTypeCode"); }}
                    onChange={handleSupplierTypeChange}
                />
            </div>
            <div className="menu-record-form__field menu-record-form__field--col-3">
                <TextBox
                    autoFocus={isNew}
                    id="supplier-name-input"
                    name="SL_Name"
                    label="Supplier Name"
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
                    id="supplier-contact-person-input"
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
                    id="supplier-mobile-input"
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
                    id="supplier-email-input"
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
                    id="supplier-website-input"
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

function SupplierAddressFields({ formValues, formErrors, saving, handleFieldChange, handleFieldBlur,
    stateOptions, loadingStates, handleStateChange }: SupplierFieldProps & {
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
                    id="supplier-address1-input"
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
                    id="supplier-address2-input"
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
                    id="supplier-address3-input"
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
                    id="supplier-city-input"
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
                    id="supplier-pin-input"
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
                    id="supplier-state-dropdown"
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

function SupplierCreditFields({ formValues, formErrors, saving, handleFieldChange, handleFieldBlur }: SupplierFieldProps): React.JSX.Element
{
    return <>
        <h3 className="menu-record-form__section-title">Tax, Banking & Credit Terms</h3>
        <div className="menu-record-form__grid">
            <div className="menu-record-form__field">
                <TextBox
                    id="supplier-gstin-input"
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
                    id="supplier-pan-input"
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
                    id="supplier-account-no-input"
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
                    id="supplier-ifsc-input"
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
                    id="supplier-credit-limit-input"
                    name="SL_Supplier_Credit_Limit"
                    label="Credit Limit"
                    maxLength={15}
                    required
                    showRequiredMark
                    value={formValues.slSupplierCreditLimit}
                    error={formErrors.slSupplierCreditLimit}
                    disabled={saving}
                    onBlur={() => { handleFieldBlur("slSupplierCreditLimit"); }}
                    onChange={(val) => { handleFieldChange("slSupplierCreditLimit", val); }}
                />
            </div>
            <div className="menu-record-form__field menu-record-form__field--col-2">
                <TextBox
                    id="supplier-credit-days-input"
                    name="SL_Supplier_Credit_Days"
                    label="Credit Days"
                    maxLength={5}
                    required
                    showRequiredMark
                    value={formValues.slSupplierCreditDays}
                    error={formErrors.slSupplierCreditDays}
                    disabled={saving}
                    onBlur={() => { handleFieldBlur("slSupplierCreditDays"); }}
                    onChange={(val) => { handleFieldChange("slSupplierCreditDays", val); }}
                />
            </div>
        </div>
    </>;
}
