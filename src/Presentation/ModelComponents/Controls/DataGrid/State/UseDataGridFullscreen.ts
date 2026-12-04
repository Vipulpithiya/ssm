import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/** Configures native fullscreen error handling. */
export interface UseDataGridFullscreenOptions
{
    readonly onError?: ((error: unknown) => void) | undefined;
}

/** Exposes a grid container ref and native fullscreen state. */
export interface UseDataGridFullscreenResult
{
    readonly containerRef: RefObject<HTMLDivElement | null>;

    readonly fullscreen: boolean;

    readonly supported: boolean;

    readonly toggleFullscreen: () => void;
}

function isFullscreenSupported(): boolean
{
    try
    {
        return document.fullscreenEnabled;
    }
    catch
    {
        return false;
    }
}

/** Owns standard Fullscreen API lifecycle without vendor-specific branches. */
export function useDataGridFullscreen(options: UseDataGridFullscreenOptions = {}): UseDataGridFullscreenResult
{
    const { onError } = options;
    const containerRef = useRef<HTMLDivElement>(null);
    const [ fullscreen, setFullscreen ] = useState(false);
    const supported = isFullscreenSupported();
    useEffect((): (() => void) | undefined =>
    {
        if (!supported)
        {
            return undefined;
        }
        const onFullscreenChange = (): void =>
        {
            setFullscreen(document.fullscreenElement === containerRef.current);
        };
        document.addEventListener("fullscreenchange", onFullscreenChange);

        return (): void =>
        {
            document.removeEventListener("fullscreenchange", onFullscreenChange);
        };
    }, [ supported ]);
    const toggleFullscreen = useCallback((): void =>
    {
        const container = containerRef.current;
        if (!supported || container === null)
        {
            return;
        }
        const operation = document.fullscreenElement === container ? document.exitFullscreen() : container.requestFullscreen();
        operation.catch((error: unknown): void =>
        {
            onError?.(error);
        });
    }, [ onError, supported ]);

    return { containerRef, fullscreen, supported, toggleFullscreen };
}
