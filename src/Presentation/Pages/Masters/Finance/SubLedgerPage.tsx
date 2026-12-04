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
    INITIAL_SUB_LEDGER_FORM_VALUES,
    hasValidationErrors,
    mergeGLDropdownOptions,
    validateSubLedger,
    type SubLedgerFormErrors,
    type SubLedgerFormValues,
    type SubLedgerSavePayload,
} from "@/Domain/Finance/SubLedgerModel";
import {
    useSubLedgerActiveGL,
    useSubLedgerDetails,
    useSubLedgerSave,
} from "@/Application/Finance/UseSubLedger";

/**
 * Sub Ledger Master screen (`010903`).
 * Handles creating new Sub Ledger accounts and updating existing ones.
 */
export function SubLedgerPage({ menu, record }: MenuScreenProps): React.JSX.Element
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

    const activeGLQuery = useSubLedgerActiveGL();
    const detailsQuery = useSubLedgerDetails(slId);
    const saveMutation = useSubLedgerSave();

    const recordDetails = detailsQuery.data?.details;
    const formSource = useMemo(() =>
    {
        const details = recordDetails;
        const values: SubLedgerFormValues = isNew || !details ? INITIAL_SUB_LEDGER_FORM_VALUES : {
            slId: details.SL_ID ?? slId,
            slName: details.SL_Name ?? "",
            glCode: details.SL_GL_Code ?? null,
            slIsActive: Boolean(details.SL_Is_Active),
        };
        return { values };
    }, [ isNew, slId, recordDetails ]);
    const [ formValues, setFormValues ] = useRecordDraft(formSource, formSource.values);
    const [ formErrors, setFormErrors ] = useRecordDraft<SubLedgerFormErrors>(formSource, {});
    const submittedSource = useRef<typeof formSource | null>(null);

    // Merge active GLs with any inactive GL returned in edit mode
    const glOptions = useMemo(() =>
    {
        const active = activeGLQuery.data ?? [];
        const inactive = detailsQuery.data?.inactiveGLs;
        return mergeGLDropdownOptions(active, inactive);
    }, [ activeGLQuery.data, detailsQuery.data?.inactiveGLs ]);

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
    const isChanged = useMemo(() =>
    {
        if (isNew)
        {
            return formValues.slName.trim() !== ""
                || formValues.glCode !== null;
        }

        const details = detailsQuery.data?.details;
        if (!details)
        {
            return false;
        }

        return formValues.slName.trim() !== (details.SL_Name ?? "").trim()
            || formValues.glCode !== (details.SL_GL_Code ?? null)
            || formValues.slIsActive !== Boolean(details.SL_Is_Active);
    }, [ isNew, formValues, detailsQuery.data?.details ]);

    const handleNameChange = (name: string): void =>
    {
        setFormValues((prev) => ({ ...prev, slName: name }));
        if (submittedSource.current === formSource)
        {
            const validation = validateSubLedger({ ...formValues, slName: name });
            setFormErrors((prevErr) => ({ ...prevErr, slName: validation.slName }));
        }
    };

    const handleGLChange = (value: string | number | null): void =>
    {
        const numeric = typeof value === "number" ? value : typeof value === "string" ? Number.parseInt(value, 10) : null;
        setFormValues((prev) => ({ ...prev, glCode: numeric }));
        if (submittedSource.current === formSource)
        {
            const validation = validateSubLedger({ ...formValues, glCode: numeric });
            setFormErrors((prevErr) => ({ ...prevErr, glCode: validation.glCode }));
        }
    };

    const handleActiveChange = (checked: boolean): void =>
    {
        setFormValues((prev) => ({ ...prev, slIsActive: checked }));
    };

    const { status, markSaved, clearSaved } = useFormStatus(slId, formValues, isChanged);

    const reset = (): void =>
    {
        if (isNew) clearSaved();
        setFormValues(formSource.values);
        setFormErrors({});
        if (submittedSource.current === formSource) submittedSource.current = null;
        document.getElementById("sl-name-input")?.focus();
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
        const validation = validateSubLedger(formValues);
        setFormErrors(validation);

        if (hasValidationErrors(validation))
        {
            return;
        }

        try
        {
            const payload: SubLedgerSavePayload = {
                SL_ID: isNew ? 0 : formValues.slId,
                SL_Name: formValues.slName.trim(),
                GL_Code: formValues.glCode!,
                SL_Is_Active: isNew ? true : formValues.slIsActive,
            };

            const result = await saveMutation.mutateAsync(payload);
            markSaved();
            await showOperationResult(result);

            if (isNew)
            {
                clearSaved();
                setFormValues(INITIAL_SUB_LEDGER_FORM_VALUES);
                setFormErrors({});
                if (submittedSource.current === formSource) submittedSource.current = null;
                document.getElementById("sl-name-input")?.focus();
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
        <MenuRecordForm menu={menu} activeActionCode={activeActionCode} title={isNew ? "New Sub Ledger" : "Edit Sub Ledger"}
            loading={!isNew && detailsQuery.isPending} loadError={!isNew ? detailsQuery.error?.message : undefined}
            isNew={isNew} changed={isChanged} saving={saveMutation.isPending} status={status} onSubmit={handleSubmit} onReset={reset}>
            <div className="menu-record-form__field">
                <TextBox
                    autoFocus={isNew}
                    id="sl-name-input"
                    name="SL_Name"
                    label="Sub Ledger Name"
                    maxLength={60}
                    required
                    showRequiredMark
                    value={formValues.slName}
                    error={formErrors.slName}
                    disabled={saveMutation.isPending}
                    onChange={handleNameChange}
                />
            </div>

            <div className="menu-record-form__field">
                <DropDown
                    id="sl-gl-dropdown"
                    label="General Ledger"
                    options={glOptions}
                    value={formValues.glCode}
                    error={formErrors.glCode}
                    disabled={saveMutation.isPending || activeGLQuery.isPending}
                    onChange={handleGLChange}
                />
            </div>

            <div className="menu-record-form__field">
                <CheckBox
                    label="Is Active"
                    name="SL_Is_Active"
                    checked={formValues.slIsActive}
                    disabled={isNew || saveMutation.isPending}
                    onChange={handleActiveChange}
                />
            </div>
        </MenuRecordForm>
    );
}
