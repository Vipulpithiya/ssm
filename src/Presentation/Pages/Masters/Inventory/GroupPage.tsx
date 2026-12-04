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
    INITIAL_GROUP_FORM_VALUES,
    hasValidationErrors,
    mergeCategoryDropdownOptions,
    validateGroup,
    type GroupFormErrors,
    type GroupFormValues,
    type GroupSavePayload,
} from "@/Domain/Inventory/GroupModel";
import {
    useActiveCategories,
    useGroupDetails,
    useGroupSave,
} from "@/Application/Inventory/UseGroup";

/**
 * Group Master screen (`010107`).
 * Handles creating new Product Groups and updating existing ones.
 */
export function GroupPage({ menu, record }: MenuScreenProps): React.JSX.Element
{
    const navigate = useNavigate();
    const [ searchParams ] = useSearchParams();
    const rawKey = record?.key
        ?? searchParams.get("QString1")
        ?? searchParams.get("QString")
        ?? searchParams.get("qString1");
    const parsedKey = Number.parseInt(rawKey ?? "0", 10);
    const isNew = Number.isNaN(parsedKey) || parsedKey === 0;
    const groupCode = isNew ? 0 : parsedKey;

    const activeCategoriesQuery = useActiveCategories();
    const detailsQuery = useGroupDetails(groupCode);
    const saveMutation = useGroupSave();

    const recordDetails = detailsQuery.data?.details;
    const formSource = useMemo(() =>
    {
        const details = recordDetails;
        const values: GroupFormValues = isNew || !details ? INITIAL_GROUP_FORM_VALUES : {
            groupCode: details.Group_Code ?? groupCode,
            groupName: details.Group_Name ?? "",
            groupCategoryCode: details.Group_Category_Code ?? null,
            groupIsActive: Boolean(details.Group_Is_Active),
        };
        return { values };
    }, [ isNew, groupCode, recordDetails ]);
    const [ formValues, setFormValues ] = useRecordDraft(formSource, formSource.values);
    const [ formErrors, setFormErrors ] = useRecordDraft<GroupFormErrors>(formSource, {});
    const submittedSource = useRef<typeof formSource | null>(null);

    // Merge active categories with inactive categories from edit load
    const categoryOptions = useMemo(() =>
    {
        const active = activeCategoriesQuery.data ?? [];
        const inactive = detailsQuery.data?.inactiveCategories ?? [];
        return mergeCategoryDropdownOptions(active, inactive, formValues.groupCategoryCode);
    }, [ activeCategoriesQuery.data, detailsQuery.data?.inactiveCategories, formValues.groupCategoryCode ]);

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
            action.route.includes(`QString1=${groupCode}`)
            || action.route.toLowerCase().includes("edit")
            || action.name.toLocaleLowerCase() === "edit",
        );
        return editAction?.code ?? null;
    }, [ menu.actions, recordActionCode, isNew, groupCode ]);

    // Check if form values differ from initial or loaded record state
    const isChanged = useMemo(() =>
    {
        if (isNew)
        {
            return formValues.groupName.trim() !== "" || formValues.groupCategoryCode !== null;
        }

        const details = detailsQuery.data?.details;
        if (!details)
        {
            return false;
        }

        return formValues.groupName.trim() !== (details.Group_Name ?? "").trim()
            || formValues.groupCategoryCode !== details.Group_Category_Code
            || formValues.groupIsActive !== Boolean(details.Group_Is_Active);
    }, [ isNew, formValues, detailsQuery.data?.details ]);

    const handleNameChange = (name: string): void =>
    {
        setFormValues((prev) => ({ ...prev, groupName: name }));
        if (submittedSource.current === formSource)
        {
            const validation = validateGroup({ ...formValues, groupName: name });
            setFormErrors((prevErr) => ({ ...prevErr, groupName: validation.groupName }));
        }
    };

    const handleCategoryChange = (val: string | number | null): void =>
    {
        const numVal = typeof val === "number" ? val : typeof val === "string" && val.trim() !== "" && !Number.isNaN(Number(val)) ? Number(val) : null;
        setFormValues((prev) => ({ ...prev, groupCategoryCode: numVal }));
        if (submittedSource.current === formSource)
        {
            const validation = validateGroup({ ...formValues, groupCategoryCode: numVal });
            setFormErrors((prevErr) => ({ ...prevErr, groupCategoryCode: validation.groupCategoryCode }));
        }
    };

    const handleActiveChange = (checked: boolean): void =>
    {
        setFormValues((prev) => ({ ...prev, groupIsActive: checked }));
    };

    const { status, markSaved, clearSaved } = useFormStatus(groupCode, formValues, isChanged);

    const reset = (): void =>
    {
        if (isNew) clearSaved();
        setFormValues(formSource.values);
        setFormErrors({});
        if (submittedSource.current === formSource) submittedSource.current = null;
        document.getElementById("group-name-input")?.focus();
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
        const validation = validateGroup(formValues);
        setFormErrors(validation);

        if (hasValidationErrors(validation))
        {
            return;
        }

        try
        {
            const payload: GroupSavePayload = {
                Group_Code: groupCode,
                Group_Name: formValues.groupName.trim(),
                Group_Category_Code: formValues.groupCategoryCode as number,
                Group_Is_Active: isNew ? true : formValues.groupIsActive,
            };

            const result = await saveMutation.mutateAsync(payload);
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;
            markSaved();
            await showOperationResult(result);
            if (sessionScope !== authenticationTokenStorage.getSessionRevision()) return;

            if (isNew)
            {
                clearSaved();
                setFormValues(INITIAL_GROUP_FORM_VALUES);
                setFormErrors({});
                if (submittedSource.current === formSource) submittedSource.current = null;
                document.getElementById("group-name-input")?.focus();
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
        <MenuRecordForm menu={menu} activeActionCode={activeActionCode} title={isNew ? "New Group" : "Edit Group"}
            loading={!isNew && detailsQuery.isPending} loadError={!isNew ? detailsQuery.error?.message : undefined}
            isNew={isNew} changed={isChanged} saving={saveMutation.isPending} status={status} onSubmit={handleSubmit} onReset={reset}>
            <div className="menu-record-form__field">
                <TextBox
                    autoFocus={isNew}
                    disabled={saveMutation.isPending}
                    error={formErrors.groupName}
                    id="group-name-input"
                    label="Group Name"
                    maxLength={60}
                    name="Group_Name"
                    required
                    showRequiredMark
                    value={formValues.groupName}
                    onChange={handleNameChange}
                />
            </div>

            <div className="menu-record-form__field">
                <DropDown
                    disabled={saveMutation.isPending || activeCategoriesQuery.isPending}
                    error={formErrors.groupCategoryCode}
                    id="group-category-dropdown"
                    label="Category"
                    options={categoryOptions}
                    value={formValues.groupCategoryCode}
                    onChange={handleCategoryChange}
                />
            </div>

            <div className="menu-record-form__field">
                <CheckBox
                    checked={isNew ? true : formValues.groupIsActive}
                    disabled={isNew || saveMutation.isPending}
                    label="Is Active"
                    name="Group_Is_Active"
                    onChange={handleActiveChange}
                />
            </div>
        </MenuRecordForm>
    );
}
