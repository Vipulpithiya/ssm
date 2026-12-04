import { useSyncExternalStore } from "react";

function subscribe(): () => void
{
    return (): void =>
    {
        // This fixed capability has no external subscription to release.
    };
}

function getClientSnapshot(): boolean
{
    return true;
}

function getServerSnapshot(): boolean
{
    return false;
}

/** Keeps browser-only work out of server rendering and the matching first hydration render. */
export function useBrowserReady(): boolean
{
    return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}
