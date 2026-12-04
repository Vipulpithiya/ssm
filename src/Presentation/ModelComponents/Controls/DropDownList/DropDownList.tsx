import { SearchableSelect } from "#platform/controls/Select/SearchableSelect/SearchableSelect.tsx";
import type { SelectValue } from "#platform/controls/Select/SelectContracts.ts";
import type { DropDownListProps } from "./DropDownListProps.ts";

/** Renders a strongly typed single-selection field. */
export function DropDownList<TValue extends SelectValue = SelectValue>(props: DropDownListProps<TValue>): React.JSX.Element
{
    const { onChange, value, ...selectProps } = props;

    return (
        <SearchableSelect<TValue, TValue | undefined>
            {...selectProps}
            {...(onChange === undefined ? {} : {
                onChange: (selectedValue: TValue | undefined): void =>
                {
                    onChange(selectedValue ?? null);
                },
            })}
            {...(value === null || value === undefined ? {} : { value })}
        />
    );
}
