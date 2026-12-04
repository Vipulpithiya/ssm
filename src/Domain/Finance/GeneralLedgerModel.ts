import type { DropDownOption } from "@/Presentation/ModelComponents/DropDown/DropDown";

/** Dropdown item returned by /api/Dropdown/Finance/Group/Active and Result Set 0 of Details */
export interface FinanceGroupDropdownRow
{
    readonly Col1: number;
    readonly Col2: string;
}

/** Record details returned in Result Set 1 of /api/Finance/GL-Master/Details */
export interface GeneralLedgerDetails
{
    readonly GL_Code: number;
    readonly GL_Name: string;
    readonly GL_Group_Code: number;
    readonly GL_Is_Active: boolean;
}

/** Result sets from GET /api/Finance/GL-Master/Details */
export interface GeneralLedgerDetailsResult
{
    readonly inactiveGroups: readonly FinanceGroupDropdownRow[];
    readonly details: GeneralLedgerDetails | null;
}

/** Payload sent to POST /api/Finance/GL-Master/Save */
export interface GeneralLedgerSavePayload
{
    readonly GL_Code: number;
    readonly GL_Name: string;
    readonly GL_Group_Code: number;
    readonly GL_Is_Active: boolean;
}

/** Client-side form values for General Ledger master */
export interface GeneralLedgerFormValues
{
    readonly glCode: number;
    readonly glName: string;
    readonly glGroupCode: number | null;
    readonly glIsActive: boolean;
}

/** Form validation errors */
export interface GeneralLedgerFormErrors
{
    readonly glName?: string;
    readonly glGroupCode?: string;
}

export const INITIAL_GENERAL_LEDGER_FORM_VALUES: GeneralLedgerFormValues = {
    glCode: 0,
    glName: "",
    glGroupCode: null,
    glIsActive: true,
};

/**
 * Combines active groups with any inactive groups returned for an existing record,
 * deduplicating by group code (Col1).
 */
export function mergeGroupDropdownOptions(
    activeGroups: readonly FinanceGroupDropdownRow[],
    inactiveGroups?: readonly FinanceGroupDropdownRow[] | null,
): readonly DropDownOption[]
{
    const options: DropDownOption[] = activeGroups.map((group) => ({
        value: group.Col1,
        text: group.Col2,
    }));
    const seen = new Set(options.map((opt) => opt.value));

    if (inactiveGroups)
    {
        for (const group of inactiveGroups)
        {
            if (!seen.has(group.Col1))
            {
                seen.add(group.Col1);
                options.push({
                    value: group.Col1,
                    text: group.Col2,
                });
            }
        }
    }

    return options;
}

/** Validates General Ledger master form fields */
export function validateGeneralLedger(values: GeneralLedgerFormValues): GeneralLedgerFormErrors
{
    const errors: { glName?: string; glGroupCode?: string } = {};

    const trimmedName = values.glName.trim();
    if (!trimmedName)
    {
        errors.glName = "GL Name is required.";
    }
    else if (trimmedName.length > 60)
    {
        errors.glName = "GL Name cannot exceed 60 characters.";
    }

    if (values.glGroupCode === null || values.glGroupCode <= 0)
    {
        errors.glGroupCode = "Group selection is required.";
    }

    return errors;
}

export function hasValidationErrors(errors: GeneralLedgerFormErrors): boolean
{
    return Boolean(errors.glName || errors.glGroupCode);
}
