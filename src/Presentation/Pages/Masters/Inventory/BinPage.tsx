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
    INITIAL_BIN_FORM_VALUES,
    hasValidationErrors,
    mergeWarehouseDropdownOptions,
    validateBin,
    type BinFormErrors,
    type BinFormValues,
    type BinSavePayload,
} from "@/Domain/Inventory/BinModel";
import {
    useActiveWarehouses,
    useBinDetails,
    useBinSave,
} from "@/Application/Inventory/UseBin";

/**
 * BIN Master screen (`010103`).
 * Handles creating new BINs and updating existing ones.
 */
export function BinPage({ menu, record }: MenuScreenProps): React.JSX.Element
{
    const navigate = useNavigate();
    const [ searchParams ] = useSearchParams();
    const rawKey = record?.key
        ?? searchParams.get("QString1")
        ?? searchParams.get("QString")
        ?? searchParams.get("qString1");
    const parsedKey = Number.parseInt(rawKey ?? "0", 10);
    const isNew = Number.isNaN(parsedKey) || parsedKey === 0;
    const binCode = isNew ? 0 : parsedKey;

    const activeWarehousesQuery = useActiveWarehouses();
    const detailsQuery = useBinDetails(binCode);
    const saveMutation = useBinSave();

    const recordDetails = detailsQuery.data?.details;
    const formSource = useMemo(() =>
    {
        const details = recordDetails;
        const values: BinFormValues = isNew || !details ? INITIAL_BIN_FORM_VALUES : {
            binCode: details.BIN_Code ?? binCode,
            binName: details.BIN_Name ?? "",
            binWhCode: details.BIN_WH_Code ?? null,
            binIsActive: Boolean(details.BIN_Is_Active),
        };
        return { values };
    }, [ isNew, binCode, recordDetails ]);
    const [ formValues, setFormValues ] = useRecordDraft(formSource, formSource.values);
    const [ formErrors, setFormErrors ] = useRecordDraft<BinFormErrors>(formSource, {});
    const submittedSource = useRef<typeof formSource | null>(null);

    // Merge active warehouses with inactive warehouses from edit load
    const warehouseOptions = useMemo(() =>
    {
        const active = activeWarehousesQuery.data ?? [];
        const inactive = detailsQuery.data?.inactiveWarehouses ?? [];
        return mergeWarehouseDropdownOptions(active, inactive, formValues.binWhCode);
    }, [ activeWarehousesQuery.data, detailsQuery.data?.inactiveWarehouses, formValues.binWhCode ]);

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
            action.route.includes(`QString1=${binCode}`)
            || action.route.toLowerCase().includes("edit")
            || action.name.toLocaleLowerCase() === "edit",
        );
        return editAction?.code ?? null;
    }, [ menu.actions, recordActionCode, isNew, binCode ]);

    // Check if form values differ from initial or loaded record state
    const isChanged = useMemo(() =>
    {
        if (isNew)
        {
            return formValues.binName.trim() !== "" || formValues.binWhCode !== null;
        }

        const details = detailsQuery.data?.details;
        if (!details)
        {
            return false;
        }

        return formValues.binName.trim() !== (details.BIN_Name ?? "").trim()
            || formValues.binWhCode !== details.BIN_WH_Code
            || formValues.binIsActive !== Boolean(details.BIN_Is_Active);
    }, [ isNew, formValues, detailsQuery.data?.details ]);

    const handleNameChange = (name: string): void =>
    {
        setFormValues((prev) => ({ ...prev, binName: name }));
        if (submittedSource.current === formSource)
        {
            const validation = validateBin({ ...formValues, binName: name });
            setFormErrors((prevErr) => ({ ...prevErr, binName: validation.binName }));
        }
    };

    const handleWarehouseChange = (val: string | number | null): void =>
    {
        const numVal = typeof val === "number" ? val : typeof val === "string" && val.trim() !== "" && !Number.isNaN(Number(val)) ? Number(val) : null;
        setFormValues((prev) => ({ ...prev, binWhCode: numVal }));
        if (submittedSource.current === formSource)
        {
            const validation = validateBin({ ...formValues, binWhCode: numVal });
            setFormErrors((prevErr) => ({ ...prevErr, binWhCode: validation.binWhCode }));
        }
    };

    const handleActiveChange = (checked: boolean): void =>
    {
        setFormValues((prev) => ({ ...prev, binIsActive: checked }));
    };

    const { status, markSaved, clearSaved } = useFormStatus(binCode, formValues, isChanged);

    const reset = (): void =>
    {
        if (isNew) clearSaved();
        setFormValues(formSource.values);
        setFormErrors({});
        if (submittedSource.current === formSource) submittedSource.current = null;
        document.getElementById("bin-name-input")?.focus();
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
        const validation = validateBin(formValues);
        setFormErrors(validation);

        if (hasValidationErrors(validation))
        {
            return;
        }

        try
        {
            const payload: BinSavePayload = {
                BIN_Code: binCode,
                BIN_Name: formValues.binName.trim(),
                BIN_WH_Code: formValues.binWhCode as number,
                BIN_Is_Active: isNew ? true : formValues.binIsActive,
            };

            const result = await saveMutation.mutateAsync(payload);
            markSaved();
            await showOperationResult(result);

            if (isNew)
            {
                clearSaved();
                setFormValues(INITIAL_BIN_FORM_VALUES);
                setFormErrors({});
                if (submittedSource.current === formSource) submittedSource.current = null;
                document.getElementById("bin-name-input")?.focus();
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
        <MenuRecordForm menu={menu} activeActionCode={activeActionCode} title={isNew ? "New BIN" : "Edit BIN"}
            loading={!isNew && detailsQuery.isPending} loadError={!isNew ? detailsQuery.error?.message : undefined}
            isNew={isNew} changed={isChanged} saving={saveMutation.isPending} status={status} onSubmit={handleSubmit} onReset={reset}>
            <div className="menu-record-form__field">
                <TextBox
                    autoFocus={isNew}
                    id="bin-name-input"
                    name="BIN_Name"
                    label="BIN Name"
                    maxLength={60}
                    required
                    showRequiredMark
                    value={formValues.binName}
                    error={formErrors.binName}
                    disabled={saveMutation.isPending}
                    onChange={handleNameChange}
                />
            </div>

            <div className="menu-record-form__field">
                <DropDown
                    disabled={saveMutation.isPending || activeWarehousesQuery.isPending}
                    error={formErrors.binWhCode}
                    id="bin-warehouse-dropdown"
                    label="Warehouse"
                    options={warehouseOptions}
                    value={formValues.binWhCode}
                    onChange={handleWarehouseChange}
                />
            </div>

            <div className="menu-record-form__field">
                <CheckBox
                    label="Is Active"
                    name="BIN_Is_Active"
                    checked={isNew ? true : formValues.binIsActive}
                    disabled={isNew || saveMutation.isPending}
                    onChange={handleActiveChange}
                />
            </div>
        </MenuRecordForm>
    );
}
