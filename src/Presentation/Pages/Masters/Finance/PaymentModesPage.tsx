import { useMemo, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { newRecordNavigationTarget } from "@/Application/Navigation/Index";
import {
    CheckBox,
    TextBox,
    showOperationResult,
} from "@/Presentation/ModelComponents/AppControls";
import { useAuthentication } from "@/Application/Authentication/UseAuthentication";
import { errorOperationResult } from "@/Infrastructure/Api/OperationResult";
import { MenuRecordForm } from "@/Presentation/Pages/Shared/MenuRecordForm";
import { useRecordDraft } from "@/Presentation/Pages/Shared/UseRecordDraft";
import { useFormStatus } from "@/Presentation/Pages/Shared/UseFormStatus";
import type { MenuScreenProps } from "@/Presentation/Pages/Shared/MenuScreenProps";
import {
    INITIAL_PAYMENT_MODE_FORM_VALUES,
    hasValidationErrors,
    validatePaymentMode,
    type PaymentModeFormErrors,
    type PaymentModeFormValues,
    type PaymentModeSavePayload,
} from "@/Domain/Finance/PaymentModesModel";
import {
    usePaymentModeDetails,
    usePaymentModeSave,
} from "@/Application/Finance/UsePaymentModes";

/**
 * Payment Modes Master screen (`010911`).
 * Handles creating new payment modes and updating existing ones.
 */
export function PaymentModesPage({ menu, record }: MenuScreenProps): React.JSX.Element
{
    const navigate = useNavigate();
    const [ searchParams ] = useSearchParams();
    const rawKey = record?.key
        ?? searchParams.get("QString1")
        ?? searchParams.get("QString")
        ?? searchParams.get("qString1");
    const parsedKey = Number.parseInt(rawKey ?? "0", 10);
    const isNew = Number.isNaN(parsedKey) || parsedKey === 0;
    const paymentModeCode = isNew ? 0 : parsedKey;

    const { session } = useAuthentication();
    const branchCode = session?.branchCode ?? 0;

    const detailsQuery = usePaymentModeDetails(paymentModeCode);
    const saveMutation = usePaymentModeSave();

    const recordDetails = detailsQuery.data?.details;
    const formSource = useMemo(() =>
    {
        const details = recordDetails;
        const values: PaymentModeFormValues = isNew || !details ? INITIAL_PAYMENT_MODE_FORM_VALUES : {
            paymentModeCode: details.Payment_Mode_Code ?? paymentModeCode,
            paymentModeName: details.Payment_Mode_Name ?? "",
            paymentModeIsActive: Boolean(details.Payment_Mode_Is_Active),
        };
        return { values };
    }, [ isNew, paymentModeCode, recordDetails ]);
    const [ formValues, setFormValues ] = useRecordDraft(formSource, formSource.values);
    const [ formErrors, setFormErrors ] = useRecordDraft<PaymentModeFormErrors>(formSource, {});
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
            const newAction = menu.actions.find((action) =>
                action.route.includes("QString1=0") || action.name.toLocaleLowerCase() === "new",
            );
            return newAction?.code ?? null;
        }
        const editAction = menu.actions.find((action) =>
            action.route.includes(`QString1=${paymentModeCode}`)
            || action.route.toLowerCase().includes("edit")
            || action.name.toLocaleLowerCase() === "edit",
        );
        return editAction?.code ?? null;
    }, [ menu.actions, recordActionCode, isNew, paymentModeCode ]);

    // Check if form values differ from initial or loaded record state
    const isChanged = useMemo(() =>
    {
        if (isNew)
        {
            return formValues.paymentModeName.trim() !== "";
        }

        const details = detailsQuery.data?.details;
        if (!details)
        {
            return false;
        }

        return formValues.paymentModeName.trim() !== (details.Payment_Mode_Name ?? "").trim()
            || formValues.paymentModeIsActive !== Boolean(details.Payment_Mode_Is_Active);
    }, [ isNew, formValues, detailsQuery.data?.details ]);

    const handleNameChange = (name: string): void =>
    {
        setFormValues((prev) => ({ ...prev, paymentModeName: name }));
        if (submittedSource.current === formSource)
        {
            const validation = validatePaymentMode({ ...formValues, paymentModeName: name });
            setFormErrors((prevErr) => ({ ...prevErr, paymentModeName: validation.paymentModeName }));
        }
    };

    const handleActiveChange = (checked: boolean): void =>
    {
        setFormValues((prev) => ({ ...prev, paymentModeIsActive: checked }));
    };

    const { status, markSaved, clearSaved } = useFormStatus(paymentModeCode, formValues, isChanged);

    const reset = (): void =>
    {
        if (isNew) clearSaved();
        setFormValues(formSource.values);
        setFormErrors({});
        if (submittedSource.current === formSource) submittedSource.current = null;
        document.getElementById("payment-mode-name-input")?.focus();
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
        const validation = validatePaymentMode(formValues);
        setFormErrors(validation);

        if (hasValidationErrors(validation))
        {
            return;
        }

        try
        {
            const payload: PaymentModeSavePayload = {
                Payment_Mode_Code: paymentModeCode,
                Payment_Mode_Name: formValues.paymentModeName.trim(),
                Payment_Mode_Branch_Code: branchCode,
                Payment_Mode_Is_Active: isNew ? true : formValues.paymentModeIsActive,
            };

            const result = await saveMutation.mutateAsync(payload);
            markSaved();
            await showOperationResult(result);

            if (isNew)
            {
                clearSaved();
                setFormValues(INITIAL_PAYMENT_MODE_FORM_VALUES);
                setFormErrors({});
                if (submittedSource.current === formSource) submittedSource.current = null;
                document.getElementById("payment-mode-name-input")?.focus();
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
        <MenuRecordForm menu={menu} activeActionCode={activeActionCode} title={isNew ? "New Payment Mode" : "Edit Payment Mode"}
            loading={!isNew && detailsQuery.isPending} loadError={!isNew ? detailsQuery.error?.message : undefined}
            isNew={isNew} changed={isChanged} saving={saveMutation.isPending} status={status} onSubmit={handleSubmit} onReset={reset}>
            <div className="menu-record-form__field">
                <TextBox
                    autoFocus={isNew}
                    id="payment-mode-name-input"
                    name="Payment_Mode_Name"
                    label="Payment Mode Name"
                    maxLength={30}
                    required
                    showRequiredMark
                    value={formValues.paymentModeName}
                    error={formErrors.paymentModeName}
                    disabled={saveMutation.isPending}
                    onChange={handleNameChange}
                />
            </div>

            <div className="menu-record-form__field">
                <CheckBox
                    label="Is Active"
                    name="Payment_Mode_Is_Active"
                    checked={formValues.paymentModeIsActive}
                    disabled={isNew || saveMutation.isPending}
                    onChange={handleActiveChange}
                />
            </div>
        </MenuRecordForm>
    );
}
