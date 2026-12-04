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
    INITIAL_UOM_FORM_VALUES,
    hasValidationErrors,
    validateUom,
    type UomFormErrors,
    type UomFormValues,
    type UomSavePayload,
} from "@/Domain/Inventory/UomModel";
import {
    useUomDetails,
    useUomSave,
} from "@/Application/Inventory/UseUom";

/**
 * UOM Master screen (`010105`).
 * Handles creating new units of measure and updating existing ones.
 */
export function UomPage({ menu, record }: MenuScreenProps): React.JSX.Element
{
    const navigate = useNavigate();
    const [ searchParams ] = useSearchParams();
    const rawKey = record?.key
        ?? searchParams.get("QString1")
        ?? searchParams.get("QString")
        ?? searchParams.get("qString1");
    const parsedKey = Number.parseInt(rawKey ?? "0", 10);
    const isNew = Number.isNaN(parsedKey) || parsedKey === 0;
    const uomCode = isNew ? 0 : parsedKey;

    const detailsQuery = useUomDetails(uomCode);
    const saveMutation = useUomSave();

    const recordDetails = detailsQuery.data?.details;
    const formSource = useMemo(() =>
    {
        const details = recordDetails;
        const values: UomFormValues = isNew || !details ? INITIAL_UOM_FORM_VALUES : {
            uomCode: details.UOM_Code ?? uomCode,
            uomName: details.UOM_Name ?? "",
            uomIsActive: Boolean(details.UOM_Is_Active),
        };
        return { values };
    }, [ isNew, uomCode, recordDetails ]);
    const [ formValues, setFormValues ] = useRecordDraft(formSource, formSource.values);
    const [ formErrors, setFormErrors ] = useRecordDraft<UomFormErrors>(formSource, {});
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
            action.route.includes(`QString1=${uomCode}`)
            || action.route.toLowerCase().includes("edit")
            || action.name.toLocaleLowerCase() === "edit",
        );
        return editAction?.code ?? null;
    }, [ menu.actions, recordActionCode, isNew, uomCode ]);

    // Check if form values differ from initial or loaded record state
    const isChanged = useMemo(() =>
    {
        if (isNew)
        {
            return formValues.uomName.trim() !== "";
        }

        const details = detailsQuery.data?.details;
        if (!details)
        {
            return false;
        }

        return formValues.uomName.trim() !== (details.UOM_Name ?? "").trim()
            || formValues.uomIsActive !== Boolean(details.UOM_Is_Active);
    }, [ isNew, formValues, detailsQuery.data?.details ]);

    const handleNameChange = (name: string): void =>
    {
        setFormValues((prev) => ({ ...prev, uomName: name }));
        if (submittedSource.current === formSource)
        {
            const validation = validateUom({ ...formValues, uomName: name });
            setFormErrors((prevErr) => ({ ...prevErr, uomName: validation.uomName }));
        }
    };

    const handleActiveChange = (checked: boolean): void =>
    {
        setFormValues((prev) => ({ ...prev, uomIsActive: checked }));
    };

    const { status, markSaved, clearSaved } = useFormStatus(uomCode, formValues, isChanged);

    const reset = (): void =>
    {
        if (isNew) clearSaved();
        setFormValues(formSource.values);
        setFormErrors({});
        if (submittedSource.current === formSource) submittedSource.current = null;
        document.getElementById("uom-name-input")?.focus();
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
        const validation = validateUom(formValues);
        setFormErrors(validation);

        if (hasValidationErrors(validation))
        {
            return;
        }

        try
        {
            const payload: UomSavePayload = {
                UOM_Code: uomCode,
                UOM_Name: formValues.uomName.trim(),
                UOM_Is_Active: isNew ? true : formValues.uomIsActive,
            };

            const result = await saveMutation.mutateAsync(payload);
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            markSaved();
            await showOperationResult(result);
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;

            if (isNew)
            {
                clearSaved();
                setFormValues(INITIAL_UOM_FORM_VALUES);
                setFormErrors({});
                if (submittedSource.current === formSource) submittedSource.current = null;
                document.getElementById("uom-name-input")?.focus();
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
        <MenuRecordForm menu={menu} activeActionCode={activeActionCode} title={isNew ? "New UOM" : "Edit UOM"}
            loading={!isNew && detailsQuery.isPending} loadError={!isNew ? detailsQuery.error?.message : undefined}
            isNew={isNew} changed={isChanged} saving={saveMutation.isPending} status={status} onSubmit={handleSubmit} onReset={reset}>
            <div className="menu-record-form__field">
                <TextBox
                    autoFocus={isNew}
                    id="uom-name-input"
                    name="UOM_Name"
                    label="UOM Name"
                    maxLength={15}
                    required
                    showRequiredMark
                    value={formValues.uomName}
                    error={formErrors.uomName}
                    disabled={saveMutation.isPending}
                    onChange={handleNameChange}
                />
            </div>

            <div className="menu-record-form__field">
                <CheckBox
                    label="Is Active"
                    name="UOM_Is_Active"
                    checked={formValues.uomIsActive}
                    disabled={isNew || saveMutation.isPending}
                    onChange={handleActiveChange}
                />
            </div>
        </MenuRecordForm>
    );
}
