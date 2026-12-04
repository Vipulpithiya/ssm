import type { SavedSelectReference, SelectOption, SelectValue } from "./SelectContracts.ts";

/** Labels missing or explicitly ineligible saved references locally; they remain removable but cannot be selected again. */
export function withSavedSelectOptions<TValue extends SelectValue>(options: readonly SelectOption<TValue>[], references: readonly SavedSelectReference<TValue>[]): readonly SelectOption<TValue>[]
{
    const result = [ ...options ];
    const values = new Set(options.map((option) => option.Value));
    for (const reference of references)
    {
        if (values.has(reference.Value) && reference.isActive !== false && reference.isApproved !== false)
        {
            continue;
        }
        values.add(reference.Value);
        const status = reference.isActive === false ? "INACTIVE" : reference.isApproved === false ? "UNAPPROVED" : "UNAVAILABLE";
        const saved: SelectOption<TValue> = { Text: `${reference.Text} - (${status})`, Value: reference.Value, disabled: true, removable: true };
        const index = result.findIndex((option) => option.Value === reference.Value);
        if (index < 0)
        {
            result.push(saved);
        }
        else
        {
            result[index] = saved;
        }
    }

    return result;
}
