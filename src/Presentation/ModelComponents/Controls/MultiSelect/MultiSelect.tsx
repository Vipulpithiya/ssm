import { useMemo } from "react";
import { SearchableSelect } from "#platform/controls/Select/SearchableSelect/SearchableSelect.tsx";
import type { SelectValue } from "#platform/controls/Select/SelectContracts.ts";
import type { MultiSelectProps } from "./MultiSelectProps.ts";

const DefaultVisibleTagCount = 5;

/** Renders a strongly typed multiple-selection field with a bounded visible tag count. */
export function MultiSelect<TValue extends SelectValue = SelectValue>(props: MultiSelectProps<TValue>): React.JSX.Element
{
    const { onChange, value: suppliedValue, ...selectProps } = props;
    const value = useMemo(() => suppliedValue === undefined ? undefined : [ ...suppliedValue ], [ suppliedValue ]);

    return (
        <SearchableSelect<TValue, TValue[]>
            {...selectProps}
            maxTagCount={selectProps.maxTagCount ?? DefaultVisibleTagCount}
            mode="multiple"
            onChange={(selectedValues): void =>
            {
                onChange?.([ ...selectedValues ]);
            }}
            {...(value === undefined ? {} : { value })}
        />
    );
}
