import { useMemo, useSyncExternalStore } from "react";

interface ObjectUrlSource
{
    readonly getSnapshot: () => string | null;

    readonly subscribe: (changed: () => void) => () => void;
}

function createSource(value: Blob | null): ObjectUrlSource
{
    let url: string | null = null;
    const listeners = new Set<() => void>();

    return {
        getSnapshot: (): string | null => url,
        subscribe: (changed): (() => void) =>
        {
            if (listeners.size === 0 && value !== null)
            {
                url = URL.createObjectURL(value);
            }
            listeners.add(changed);
            changed();

            return (): void =>
            {
                listeners.delete(changed);
                if (listeners.size === 0 && url !== null)
                {
                    URL.revokeObjectURL(url);
                    url = null;
                }
            };
        },
    };
}

function getServerSnapshot(): null
{
    return null;
}

/** Creates and always revokes one temporary object URL for a Blob. */
export function useObjectUrl(value: Blob | null): string | null
{
    const source = useMemo(() => createSource(value), [ value ]);

    return useSyncExternalStore(source.subscribe, source.getSnapshot, getServerSnapshot);
}
