import { useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

/** Defaults follow the current loaded record. Only user edits need their own state. */
export function useRecordDraft<Value>(source: object, defaults: Value): readonly [Value, Dispatch<SetStateAction<Value>>]
{
    const [ draft, setDraft ] = useState<{ readonly source: object; readonly value: Value } | null>(null);
    const activeSource = useRef(source);
    useLayoutEffect(() => { activeSource.current = source; }, [ source ]);

    const value = draft?.source === source ? draft.value : defaults;
    function update(action: SetStateAction<Value>): void
    {
        if (activeSource.current !== source) return;
        setDraft((previous) =>
        {
            const current = previous?.source === source ? previous.value : defaults;
            const next = typeof action === "function" ? (action as (value: Value) => Value)(current) : action;
            return Object.is(next, current) ? previous : { source, value: next };
        });
    }

    return [ value, update ];
}
