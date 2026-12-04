import type { DropDownOption } from "@/Presentation/ModelComponents/DropDown/DropDown";

/** Dropdown item returned by /api/Dropdown/Finance/GL/Active and Result Set 0 of Details */
export interface FinanceGLDropdownRow
{
    readonly Col1: number;
    readonly Col2: string;
}

/** Record details returned in Result Set 1 of /api/Finance/SL-Master-Others/Details */
export interface SubLedgerDetails
{
    readonly SL_ID?: number;
    readonly SL_Name: string;
    readonly SL_GL_Code: number;
    readonly SL_Is_Active: boolean;
}

/** Result sets from GET /api/Finance/SL-Master-Others/Details */
export interface SubLedgerDetailsResult
{
    readonly inactiveGLs: readonly FinanceGLDropdownRow[];
    readonly details: SubLedgerDetails | null;
}

/** Payload sent to POST /api/Finance/SL-Master-Others/Save */
export interface SubLedgerSavePayload
{
    readonly SL_ID: number;
    readonly SL_Name: string;
    readonly GL_Code: number;
    readonly SL_Is_Active: boolean;
}

/** Client-side form values for Sub Ledger master */
export interface SubLedgerFormValues
{
    readonly slId: number;
    readonly slName: string;
    readonly glCode: number | null;
    readonly slIsActive: boolean;
}

/** Form validation errors */
export interface SubLedgerFormErrors
{
    readonly slName?: string;
    readonly glCode?: string;
}

export const INITIAL_SUB_LEDGER_FORM_VALUES: SubLedgerFormValues = {
    slId: 0,
    slName: "",
    glCode: null,
    slIsActive: true,
};

/**
 * Combines active General Ledgers with any inactive GLs returned for an existing record,
 * deduplicating by GL code (Col1).
 */
export function mergeGLDropdownOptions(
    activeGLs: readonly FinanceGLDropdownRow[],
    inactiveGLs?: readonly FinanceGLDropdownRow[] | null,
): readonly DropDownOption[]
{
    const options: DropDownOption[] = activeGLs.map((gl) => ({
        value: gl.Col1,
        text: gl.Col2,
    }));
    const seen = new Set(options.map((opt) => opt.value));

    if (inactiveGLs)
    {
        for (const gl of inactiveGLs)
        {
            if (!seen.has(gl.Col1))
            {
                seen.add(gl.Col1);
                options.push({
                    value: gl.Col1,
                    text: gl.Col2,
                });
            }
        }
    }

    return options;
}

/** Validates Sub Ledger master form fields */
export function validateSubLedger(values: SubLedgerFormValues): SubLedgerFormErrors
{
    const errors: { slName?: string; glCode?: string } = {};

    const trimmedName = values.slName.trim();
    if (!trimmedName)
    {
        errors.slName = "Sub Ledger Name is required.";
    }
    else if (trimmedName.length > 60)
    {
        errors.slName = "Sub Ledger Name cannot exceed 60 characters.";
    }

    if (values.glCode === null || values.glCode <= 0)
    {
        errors.glCode = "General Ledger selection is required.";
    }

    return errors;
}

export function hasValidationErrors(errors: SubLedgerFormErrors): boolean
{
    return Boolean(errors.slName || errors.glCode);
}
