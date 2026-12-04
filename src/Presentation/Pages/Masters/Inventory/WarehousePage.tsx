import { useMemo, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { newRecordNavigationTarget } from "@/Application/Navigation/Index";
import {
    CheckBox,
    TextBox,
    showOperationResult,
} from "@/Presentation/ModelComponents/AppControls";
import { errorOperationResult } from "@/Infrastructure/Api/OperationResult";
import { MenuRecordForm } from "@/Presentation/Pages/Shared/MenuRecordForm";
import { useRecordDraft } from "@/Presentation/Pages/Shared/UseRecordDraft";
import { useFormStatus } from "@/Presentation/Pages/Shared/UseFormStatus";
import type { MenuScreenProps } from "@/Presentation/Pages/Shared/MenuScreenProps";
import {
    INITIAL_WAREHOUSE_FORM_VALUES,
    hasValidationErrors,
    validateWarehouse,
    type WarehouseFormErrors,
    type WarehouseFormValues,
    type WarehouseSavePayload,
} from "@/Domain/Inventory/WarehouseModel";
import {
    useWarehouseDetails,
    useWarehouseSave,
} from "@/Application/Inventory/UseWarehouse";

/**
 * Warehouse Master screen (`010101`).
 * Handles creating new warehouses and updating existing ones.
 */
export function WarehousePage({ menu, record }: MenuScreenProps): React.JSX.Element
{
    const navigate = useNavigate();
    const [ searchParams ] = useSearchParams();
    const rawKey = record?.key
        ?? searchParams.get("QString1")
        ?? searchParams.get("QString")
        ?? searchParams.get("qString1");
    const parsedKey = Number.parseInt(rawKey ?? "0", 10);
    const isNew = Number.isNaN(parsedKey) || parsedKey === 0;
    const whCode = isNew ? 0 : parsedKey;

    const detailsQuery = useWarehouseDetails(whCode);
    const saveMutation = useWarehouseSave();

    const recordDetails = detailsQuery.data?.details;
    const formSource = useMemo(() =>
    {
        const details = recordDetails;
        const values: WarehouseFormValues = isNew || !details ? INITIAL_WAREHOUSE_FORM_VALUES : {
            whCode: details.WH_Code ?? whCode,
            whName: details.WH_Name ?? "",
            whIsActive: Boolean(details.WH_Is_Active),
        };
        return { values };
    }, [ isNew, whCode, recordDetails ]);
    const [ formValues, setFormValues ] = useRecordDraft(formSource, formSource.values);
    const [ formErrors, setFormErrors ] = useRecordDraft<WarehouseFormErrors>(formSource, {});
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
            action.route.includes(`QString1=${whCode}`)
            || action.route.toLowerCase().includes("edit")
            || action.name.toLocaleLowerCase() === "edit",
        );
        return editAction?.code ?? null;
    }, [ menu.actions, recordActionCode, isNew, whCode ]);

    // Check if form values differ from initial or loaded record state
    const isChanged = useMemo(() =>
    {
        if (isNew)
        {
            return formValues.whName.trim() !== "";
        }

        const details = detailsQuery.data?.details;
        if (!details)
        {
            return false;
        }

        return formValues.whName.trim() !== (details.WH_Name ?? "").trim()
            || formValues.whIsActive !== Boolean(details.WH_Is_Active);
    }, [ isNew, formValues, detailsQuery.data?.details ]);

    const handleNameChange = (name: string): void =>
    {
        setFormValues((prev) => ({ ...prev, whName: name }));
        if (submittedSource.current === formSource)
        {
            const validation = validateWarehouse({ ...formValues, whName: name });
            setFormErrors((prevErr) => ({ ...prevErr, whName: validation.whName }));
        }
    };

    const handleActiveChange = (checked: boolean): void =>
    {
        setFormValues((prev) => ({ ...prev, whIsActive: checked }));
    };

    const { status, markSaved, clearSaved } = useFormStatus(whCode, formValues, isChanged);

    const reset = (): void =>
    {
        if (isNew) clearSaved();
        setFormValues(formSource.values);
        setFormErrors({});
        if (submittedSource.current === formSource) submittedSource.current = null;
        document.getElementById("warehouse-name-input")?.focus();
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
        const validation = validateWarehouse(formValues);
        setFormErrors(validation);

        if (hasValidationErrors(validation))
        {
            return;
        }

        try
        {
            const payload: WarehouseSavePayload = {
                WH_Code: whCode,
                WH_Name: formValues.whName.trim(),
                WH_Is_Active: isNew ? true : formValues.whIsActive,
            };

            const result = await saveMutation.mutateAsync(payload);
            markSaved();
            await showOperationResult(result);

            if (isNew)
            {
                clearSaved();
                setFormValues(INITIAL_WAREHOUSE_FORM_VALUES);
                setFormErrors({});
                if (submittedSource.current === formSource) submittedSource.current = null;
                document.getElementById("warehouse-name-input")?.focus();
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
        <MenuRecordForm menu={menu} activeActionCode={activeActionCode} title={isNew ? "New Warehouse" : "Edit Warehouse"}
            loading={!isNew && detailsQuery.isPending} loadError={!isNew ? detailsQuery.error?.message : undefined}
            isNew={isNew} changed={isChanged} saving={saveMutation.isPending} status={status} onSubmit={handleSubmit} onReset={reset}>
            <div className="menu-record-form__field">
                <TextBox
                    autoFocus={isNew}
                    id="warehouse-name-input"
                    name="WH_Name"
                    label="Warehouse Name"
                    maxLength={60}
                    required
                    showRequiredMark
                    value={formValues.whName}
                    error={formErrors.whName}
                    disabled={saveMutation.isPending}
                    onChange={handleNameChange}
                />
            </div>

            <div className="menu-record-form__field">
                <CheckBox
                    label="Is Active"
                    name="WH_Is_Active"
                    checked={formValues.whIsActive}
                    disabled={isNew || saveMutation.isPending}
                    onChange={handleActiveChange}
                />
            </div>
        </MenuRecordForm>
    );
}
