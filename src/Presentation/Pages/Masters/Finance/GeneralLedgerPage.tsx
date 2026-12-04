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
    INITIAL_GENERAL_LEDGER_FORM_VALUES,
    hasValidationErrors,
    mergeGroupDropdownOptions,
    validateGeneralLedger,
    type GeneralLedgerFormErrors,
    type GeneralLedgerFormValues,
    type GeneralLedgerSavePayload,
} from "@/Domain/Finance/GeneralLedgerModel";
import {
    useFinanceActiveGroups,
    useGeneralLedgerDetails,
    useGeneralLedgerSave,
} from "@/Application/Finance/UseGeneralLedger";

/**
 * General Ledger Master screen (`010901`).
 * Handles creating new GL accounts and updating existing ones.
 */
export function GeneralLedgerPage({ menu, record }: MenuScreenProps): React.JSX.Element
{
    const navigate = useNavigate();
    const [ searchParams ] = useSearchParams();
    const rawKey = record?.key ?? searchParams.get("QString1");
    const parsedKey = Number.parseInt(rawKey ?? "0", 10);
    const isNew = Number.isNaN(parsedKey) || parsedKey === 0;
    const glCode = isNew ? 0 : parsedKey;

    const activeGroupsQuery = useFinanceActiveGroups();
    const detailsQuery = useGeneralLedgerDetails(glCode);
    const saveMutation = useGeneralLedgerSave();

    const recordDetails = detailsQuery.data?.details;
    const formSource = useMemo(() =>
    {
        const details = recordDetails;
        const values: GeneralLedgerFormValues = isNew || !details ? INITIAL_GENERAL_LEDGER_FORM_VALUES : {
            glCode: details.GL_Code,
            glName: details.GL_Name ?? "",
            glGroupCode: details.GL_Group_Code ?? null,
            glIsActive: Boolean(details.GL_Is_Active),
        };
        return { values };
    }, [ isNew, recordDetails ]);
    const [ formValues, setFormValues ] = useRecordDraft(formSource, formSource.values);
    const [ formErrors, setFormErrors ] = useRecordDraft<GeneralLedgerFormErrors>(formSource, {});
    const submittedSource = useRef<typeof formSource | null>(null);

    // Merge active groups with any inactive group returned in edit mode
    const groupOptions = useMemo(() =>
    {
        const active = activeGroupsQuery.data ?? [];
        const inactive = detailsQuery.data?.inactiveGroups;
        return mergeGroupDropdownOptions(active, inactive);
    }, [ activeGroupsQuery.data, detailsQuery.data?.inactiveGroups ]);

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
        const editAction = menu.actions.find((action) => action.route.includes(`QString1=${glCode}`) || action.name.toLocaleLowerCase() === "edit");
        return editAction?.code ?? null;
    }, [ menu.actions, recordActionCode, isNew, glCode ]);

    // Check if form values differ from initial or loaded record state
    const isChanged = useMemo(() =>
    {
        if (isNew)
        {
            return formValues.glName.trim() !== ""
                || formValues.glGroupCode !== null;
        }

        const details = detailsQuery.data?.details;
        if (!details)
        {
            return false;
        }

        return formValues.glName.trim() !== (details.GL_Name ?? "").trim()
            || formValues.glGroupCode !== (details.GL_Group_Code ?? null)
            || formValues.glIsActive !== Boolean(details.GL_Is_Active);
    }, [ isNew, formValues, detailsQuery.data?.details ]);

    const handleNameChange = (name: string): void =>
    {
        setFormValues((prev) => ({ ...prev, glName: name }));
        if (submittedSource.current === formSource)
        {
            const validation = validateGeneralLedger({ ...formValues, glName: name });
            setFormErrors((prevErr) => ({ ...prevErr, glName: validation.glName }));
        }
    };

    const handleGroupChange = (value: string | number | null): void =>
    {
        const numeric = typeof value === "number" ? value : typeof value === "string" ? Number.parseInt(value, 10) : null;
        setFormValues((prev) => ({ ...prev, glGroupCode: numeric }));
        if (submittedSource.current === formSource)
        {
            const validation = validateGeneralLedger({ ...formValues, glGroupCode: numeric });
            setFormErrors((prevErr) => ({ ...prevErr, glGroupCode: validation.glGroupCode }));
        }
    };

    const handleActiveChange = (checked: boolean): void =>
    {
        setFormValues((prev) => ({ ...prev, glIsActive: checked }));
    };

    const { status, markSaved, clearSaved } = useFormStatus(glCode, formValues, isChanged);

    const reset = (): void =>
    {
        if (isNew) clearSaved();
        setFormValues(formSource.values);
        setFormErrors({});
        if (submittedSource.current === formSource) submittedSource.current = null;
        document.getElementById("gl-name-input")?.focus();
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
        const validation = validateGeneralLedger(formValues);
        setFormErrors(validation);

        if (hasValidationErrors(validation))
        {
            return;
        }

        try
        {
            const payload: GeneralLedgerSavePayload = {
                GL_Code: formValues.glCode,
                GL_Name: formValues.glName.trim(),
                GL_Group_Code: formValues.glGroupCode!,
                GL_Is_Active: isNew ? true : formValues.glIsActive,
            };

            const result = await saveMutation.mutateAsync(payload);
            markSaved();
            await showOperationResult(result);

            if (isNew)
            {
                clearSaved();
                setFormValues(INITIAL_GENERAL_LEDGER_FORM_VALUES);
                setFormErrors({});
                if (submittedSource.current === formSource) submittedSource.current = null;
                document.getElementById("gl-name-input")?.focus();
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


    return (
        <MenuRecordForm menu={menu} activeActionCode={activeActionCode} title={isNew ? "New General Ledger" : "Edit General Ledger"}
            loading={!isNew && detailsQuery.isPending} loadError={!isNew ? detailsQuery.error?.message : undefined}
            isNew={isNew} changed={isChanged} saving={saveMutation.isPending} status={status} onSubmit={handleSubmit} onReset={reset}>
            <div className="menu-record-form__field">
                <TextBox
                    autoFocus={isNew}
                    id="gl-name-input"
                    name="GL_Name"
                    label="GL Name"
                    maxLength={60}
                    required
                    showRequiredMark
                    value={formValues.glName}
                    error={formErrors.glName}
                    disabled={saveMutation.isPending}
                    onChange={handleNameChange}
                />
            </div>

            <div className="menu-record-form__field">
                <DropDown
                    id="gl-group-dropdown"
                    label="Group"
                    options={groupOptions}
                    value={formValues.glGroupCode}
                    error={formErrors.glGroupCode}
                    disabled={saveMutation.isPending || activeGroupsQuery.isPending}
                    onChange={handleGroupChange}
                />
            </div>

            <div className="menu-record-form__field">
                <CheckBox
                    label="Is Active"
                    name="GL_Is_Active"
                    checked={formValues.glIsActive}
                    disabled={isNew || saveMutation.isPending}
                    onChange={handleActiveChange}
                />
            </div>
        </MenuRecordForm>
    );
}
