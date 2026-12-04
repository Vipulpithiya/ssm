import { useMemo, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { newRecordNavigationTarget } from "@/Application/Navigation/Index";
import {
    CheckBox,
    TextBox,
    showOperationResult,
} from "@/Presentation/ModelComponents/AppControls";
import { errorOperationResult } from "@/Infrastructure/Api/OperationResult";
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { MenuRecordForm } from "@/Presentation/Pages/Shared/MenuRecordForm";
import { useRecordDraft } from "@/Presentation/Pages/Shared/UseRecordDraft";
import { useFormStatus } from "@/Presentation/Pages/Shared/UseFormStatus";
import type { MenuScreenProps } from "@/Presentation/Pages/Shared/MenuScreenProps";
import {
    INITIAL_MANUFACTURER_FORM_VALUES,
    hasValidationErrors,
    validateManufacturer,
    type ManufacturerFormErrors,
    type ManufacturerFormValues,
    type ManufacturerSavePayload,
} from "@/Domain/Inventory/ManufacturerModel";
import {
    useManufacturerDetails,
    useManufacturerSave,
} from "@/Application/Inventory/UseManufacturer";

/**
 * Manufacturer Master screen (`010113`).
 * Handles creating new Manufacturers and updating existing ones.
 */
export function ManufacturerPage({ menu, record }: MenuScreenProps): React.JSX.Element
{
    const navigate = useNavigate();
    const [ searchParams ] = useSearchParams();
    const rawKey = record?.key
        ?? searchParams.get("QString1")
        ?? searchParams.get("QString")
        ?? searchParams.get("qString1");
    const parsedKey = Number.parseInt(rawKey ?? "0", 10);
    const isNew = Number.isNaN(parsedKey) || parsedKey === 0;
    const manufacturerCode = isNew ? 0 : parsedKey;

    const detailsQuery = useManufacturerDetails(manufacturerCode);
    const saveMutation = useManufacturerSave();

    const recordDetails = detailsQuery.data?.details;
    const formSource = useMemo(() =>
    {
        const details = recordDetails;
        const values: ManufacturerFormValues = isNew || !details ? INITIAL_MANUFACTURER_FORM_VALUES : {
            manufacturerCode: details.Manufacturer_Code ?? manufacturerCode,
            manufacturerName: details.Manufacturer_Name ?? "",
            manufacturerIsActive: Boolean(details.Manufacturer_Is_Active),
        };
        return { values };
    }, [ isNew, manufacturerCode, recordDetails ]);
    const [ formValues, setFormValues ] = useRecordDraft(formSource, formSource.values);
    const [ formErrors, setFormErrors ] = useRecordDraft<ManufacturerFormErrors>(formSource, {});
    const submittedSource = useRef<typeof formSource | null>(null);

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
            action.route.includes(`QString1=${manufacturerCode}`)
            || action.route.toLowerCase().includes("edit")
            || action.name.toLocaleLowerCase() === "edit",
        );
        return editAction?.code ?? null;
    }, [ menu.actions, recordActionCode, isNew, manufacturerCode ]);

    // Check if form values differ from initial or loaded record state
    const isChanged = useMemo(() =>
    {
        if (isNew)
        {
            return formValues.manufacturerName.trim() !== "";
        }

        const details = detailsQuery.data?.details;
        if (!details)
        {
            return false;
        }

        return formValues.manufacturerName.trim() !== (details.Manufacturer_Name ?? "").trim()
            || formValues.manufacturerIsActive !== Boolean(details.Manufacturer_Is_Active);
    }, [ isNew, formValues, detailsQuery.data?.details ]);

    const handleNameChange = (name: string): void =>
    {
        setFormValues((prev) => ({ ...prev, manufacturerName: name }));
        if (submittedSource.current === formSource)
        {
            const validation = validateManufacturer({ ...formValues, manufacturerName: name });
            setFormErrors((prevErr) => ({ ...prevErr, manufacturerName: validation.manufacturerName }));
        }
    };

    const handleActiveChange = (checked: boolean): void =>
    {
        setFormValues((prev) => ({ ...prev, manufacturerIsActive: checked }));
    };

    const { status, markSaved, clearSaved } = useFormStatus(manufacturerCode, formValues, isChanged);

    const reset = (): void =>
    {
        if (isNew) clearSaved();
        setFormValues(formSource.values);
        setFormErrors({});
        if (submittedSource.current === formSource) submittedSource.current = null;
        document.getElementById("manufacturer-name-input")?.focus();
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

        const sessionScope = authenticationTokenStorage.getSessionRevision();
        submittedSource.current = formSource;
        const validation = validateManufacturer(formValues);
        setFormErrors(validation);

        if (hasValidationErrors(validation))
        {
            return;
        }

        try
        {
            const payload: ManufacturerSavePayload = {
                Manufacturer_Code: manufacturerCode,
                Manufacturer_Name: formValues.manufacturerName.trim(),
                Manufacturer_Is_Active: isNew ? true : formValues.manufacturerIsActive,
            };

            const result = await saveMutation.mutateAsync(payload);
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            markSaved();
            await showOperationResult(result);
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;

            if (isNew)
            {
                clearSaved();
                setFormValues(INITIAL_MANUFACTURER_FORM_VALUES);
                setFormErrors({});
                if (submittedSource.current === formSource) submittedSource.current = null;
                document.getElementById("manufacturer-name-input")?.focus();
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
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            await showOperationResult(errorOperationResult(error));
        }
    };


    return (
        <MenuRecordForm menu={menu} activeActionCode={activeActionCode} title={isNew ? "New Manufacturer" : "Edit Manufacturer"}
            loading={!isNew && detailsQuery.isPending} loadError={!isNew ? detailsQuery.error?.message : undefined}
            isNew={isNew} changed={isChanged} saving={saveMutation.isPending} status={status} onSubmit={handleSubmit} onReset={reset}>
            <div className="menu-record-form__field">
                <TextBox
                    autoFocus={isNew}
                    id="manufacturer-name-input"
                    name="Manufacturer_Name"
                    label="Manufacturer Name"
                    maxLength={60}
                    required
                    showRequiredMark
                    value={formValues.manufacturerName}
                    error={formErrors.manufacturerName}
                    disabled={saveMutation.isPending}
                    onChange={handleNameChange}
                />
            </div>

            <div className="menu-record-form__field">
                <CheckBox
                    label="Is Active"
                    name="Manufacturer_Is_Active"
                    checked={formValues.manufacturerIsActive}
                    disabled={isNew || saveMutation.isPending}
                    onChange={handleActiveChange}
                />
            </div>
        </MenuRecordForm>
    );
}
