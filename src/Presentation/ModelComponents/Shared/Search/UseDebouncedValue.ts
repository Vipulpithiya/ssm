import { useEffect, useState } from "react";

/** Delays propagation of rapidly changing values without delaying the input itself. */
export function useDebouncedValue<TValue>(value: TValue, delayMilliseconds: number): TValue
{
    const [ debouncedValue, setDebouncedValue ] = useState(value);
    useEffect((): (() => void) =>
    {
        const timeout = setTimeout((): void =>
        {
            setDebouncedValue(value);
        }, Math.max(0, delayMilliseconds));

        return (): void =>
        {
            clearTimeout(timeout);
        };
    }, [ delayMilliseconds, value ]);

    return debouncedValue;
}
