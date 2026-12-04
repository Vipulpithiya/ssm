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
import { authenticationTokenStorage } from "@/Infrastructure/Authentication/AuthenticationTokenStorage";
import { MenuRecordForm } from "@/Presentation/Pages/Shared/MenuRecordForm";
import { useRecordDraft } from "@/Presentation/Pages/Shared/UseRecordDraft";
import { useFormStatus } from "@/Presentation/Pages/Shared/UseFormStatus";
import type { MenuScreenProps } from "@/Presentation/Pages/Shared/MenuScreenProps";
import {
    INITIAL_SUBGROUP_FORM_VALUES,
    hasValidationErrors,
    mergeGroupDropdownOptions,
    validateSubGroup,
    type SubGroupFormErrors,
    type SubGroupFormValues,
    type SubGroupSavePayload,
} from "@/Domain/Inventory/SubGroupModel";
import {
    useActiveGroups,
    useSubGroupDetails,
    useSubGroupSave,
} from "@/Application/Inventory/UseSubGroup";

/**
 * SubGroup Master screen (`010109`).
 * Handles creating new Product SubGroups and updating existing ones.
 */
export function SubGroupPage({ menu, record }: MenuScreenProps): React.JSX.Element
{
    const navigate = useNavigate();
    const [ searchParams ] = useSearchParams();
    const rawKey = record?.key
        ?? searchParams.get("QString1")
        ?? searchParams.get("QString")
        ?? searchParams.get("qString1");
    const parsedKey = Number.parseInt(rawKey ?? "0", 10);
    const isNew = Number.isNaN(parsedKey) || parsedKey === 0;
    const subGroupCode = isNew ? 0 : parsedKey;

    const activeGroupsQuery = useActiveGroups();
    const detailsQuery = useSubGroupDetails(subGroupCode);
    const saveMutation = useSubGroupSave();

    const recordDetails = detailsQuery.data?.details;
    const formSource = useMemo(() =>
    {
        const details = recordDetails;
        const values: SubGroupFormValues = isNew || !details ? INITIAL_SUBGROUP_FORM_VALUES : {
            subGroupCode: details.SubGroup_Code ?? subGroupCode,
            subGroupName: details.SubGroup_Name ?? "",
            subGroupGroupCode: details.SubGroup_Group_Code ?? null,
            subGroupIsActive: Boolean(details.SubGroup_Is_Active),
        };
        return { values };
    }, [ isNew, subGroupCode, recordDetails ]);
    const [ formValues, setFormValues ] = useRecordDraft(formSource, formSource.values);
    const [ formErrors, setFormErrors ] = useRecordDraft<SubGroupFormErrors>(formSource, {});
    const submittedSource = useRef<typeof formSource | null>(null);

    // Merge active groups with inactive groups from edit load
    const groupOptions = useMemo(() =>
    {
        const active = activeGroupsQuery.data ?? [];
        const inactive = detailsQuery.data?.inactiveGroups ?? [];
        return mergeGroupDropdownOptions(active, inactive, formValues.subGroupGroupCode);
    }, [ activeGroupsQuery.data, detailsQuery.data?.inactiveGroups, formValues.subGroupGroupCode ]);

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
            action.route.includes(`QString1=${subGroupCode}`)
            || action.route.toLowerCase().includes("edit")
            || action.name.toLocaleLowerCase() === "edit",
        );
        return editAction?.code ?? null;
    }, [ menu.actions, recordActionCode, isNew, subGroupCode ]);

    // Check if form values differ from initial or loaded record state
    const isChanged = useMemo(() =>
    {
        if (isNew)
        {
            return formValues.subGroupName.trim() !== "" || formValues.subGroupGroupCode !== null;
        }

        const details = detailsQuery.data?.details;
        if (!details)
        {
            return false;
        }

        return formValues.subGroupName.trim() !== (details.SubGroup_Name ?? "").trim()
            || formValues.subGroupGroupCode !== details.SubGroup_Group_Code
            || formValues.subGroupIsActive !== Boolean(details.SubGroup_Is_Active);
    }, [ isNew, formValues, detailsQuery.data?.details ]);

    const handleNameChange = (name: string): void =>
    {
        setFormValues((prev) => ({ ...prev, subGroupName: name }));
        if (submittedSource.current === formSource)
        {
            const validation = validateSubGroup({ ...formValues, subGroupName: name });
            setFormErrors((prevErr) => ({ ...prevErr, subGroupName: validation.subGroupName }));
        }
    };

    const handleGroupChange = (val: string | number | null): void =>
    {
        const numVal = typeof val === "number" ? val : typeof val === "string" && val.trim() !== "" && !Number.isNaN(Number(val)) ? Number(val) : null;
        setFormValues((prev) => ({ ...prev, subGroupGroupCode: numVal }));
        if (submittedSource.current === formSource)
        {
            const validation = validateSubGroup({ ...formValues, subGroupGroupCode: numVal });
            setFormErrors((prevErr) => ({ ...prevErr, subGroupGroupCode: validation.subGroupGroupCode }));
        }
    };

    const handleActiveChange = (checked: boolean): void =>
    {
        setFormValues((prev) => ({ ...prev, subGroupIsActive: checked }));
    };

    const { status, markSaved, clearSaved } = useFormStatus(subGroupCode, formValues, isChanged);

    const reset = (): void =>
    {
        if (isNew) clearSaved();
        setFormValues(formSource.values);
        setFormErrors({});
        if (submittedSource.current === formSource) submittedSource.current = null;
        document.getElementById("subgroup-name-input")?.focus();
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
        const validation = validateSubGroup(formValues);
        setFormErrors(validation);

        if (hasValidationErrors(validation))
        {
            return;
        }

        try
        {
            const payload: SubGroupSavePayload = {
                SubGroup_Code: subGroupCode,
                SubGroup_Name: formValues.subGroupName.trim(),
                SubGroup_Group_Code: formValues.subGroupGroupCode as number,
                SubGroup_Is_Active: isNew ? true : formValues.subGroupIsActive,
            };

            const result = await saveMutation.mutateAsync(payload);
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            markSaved();
            await showOperationResult(result);
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;

            if (isNew)
            {
                clearSaved();
                setFormValues(INITIAL_SUBGROUP_FORM_VALUES);
                setFormErrors({});
                if (submittedSource.current === formSource) submittedSource.current = null;
                document.getElementById("subgroup-name-input")?.focus();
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
        <MenuRecordForm menu={menu} activeActionCode={activeActionCode} title={isNew ? "New SubGroup" : "Edit SubGroup"}
            loading={!isNew && detailsQuery.isPending} loadError={!isNew ? detailsQuery.error?.message : undefined}
            isNew={isNew} changed={isChanged} saving={saveMutation.isPending} status={status} onSubmit={handleSubmit} onReset={reset}>
            <div className="menu-record-form__field">
                <TextBox
                    autoFocus={isNew}
                    disabled={saveMutation.isPending}
                    error={formErrors.subGroupName}
                    id="subgroup-name-input"
                    label="SubGroup Name"
                    maxLength={60}
                    name="SubGroup_Name"
                    required
                    showRequiredMark
                    value={formValues.subGroupName}
                    onChange={handleNameChange}
                />
            </div>

            <div className="menu-record-form__field">
                <DropDown
                    disabled={saveMutation.isPending || activeGroupsQuery.isPending}
                    error={formErrors.subGroupGroupCode}
                    id="subgroup-group-dropdown"
                    label="Group"
                    options={groupOptions}
                    value={formValues.subGroupGroupCode}
                    onChange={handleGroupChange}
                />
            </div>

            <div className="menu-record-form__field">
                <CheckBox
                    checked={isNew ? true : formValues.subGroupIsActive}
                    disabled={isNew || saveMutation.isPending}
                    label="Is Active"
                    name="SubGroup_Is_Active"
                    onChange={handleActiveChange}
                />
            </div>
        </MenuRecordForm>
    );
}
