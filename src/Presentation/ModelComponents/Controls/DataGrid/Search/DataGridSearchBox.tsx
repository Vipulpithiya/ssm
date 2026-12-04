import { useRef, useState } from "react";
import { SearchBox } from "#platform/controls/SearchBox/SearchBox.tsx";
import type { DataGridSearchBoxProps } from "./DataGridSearchBoxProps.ts";

/** Keeps keystrokes local while the existing debounce commits grid search work. */
export function DataGridSearchBox(props: DataGridSearchBoxProps): React.JSX.Element
{
    const { onDraftChange, ...searchProps } = props;
    const [ localDraft, setLocalDraft ] = useState<string | null>(null);
    const draft = useRef(props.value);

    return <SearchBox {...searchProps} value={localDraft ?? props.value} onChange={(next): void =>
    {
        draft.current = next;
        setLocalDraft(next);
        onDraftChange(next);
    }} onSearch={(query): void =>
    {
        props.onChange(draft.current);
        props.onSearch?.(query);
    }} />;
}
