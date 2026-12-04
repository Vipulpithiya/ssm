import { useEffect, useRef, useState } from "react";

/** Tracks native fullscreen state and coordinates it with open dialogs. */
export function useReportDesignerFullscreen(dialogOpen: boolean): { readonly fullscreen: boolean; readonly toggleFullscreen: () => void }
{
    const [ fullscreen, setFullscreen ] = useState(false);
    const ownsFullscreen = useRef(false);

    useEffect(() =>
    {
        function onFullscreenChange(): void
        {
            if (ownsFullscreen.current && document.fullscreenElement !== document.documentElement)
            {
                ownsFullscreen.current = false;
                setFullscreen(false);
            }
        }

        document.addEventListener("fullscreenchange", onFullscreenChange);

        return (): void =>
        {
            document.removeEventListener("fullscreenchange", onFullscreenChange);
            if (ownsFullscreen.current && document.fullscreenElement === document.documentElement)
            {
                ownsFullscreen.current = false;
                document.exitFullscreen().catch(() => undefined);
            }
        };
    }, []);

    useEffect(() =>
    {
        if (!fullscreen || dialogOpen)
        {
            return undefined;
        }

        function onKeyDown(event: KeyboardEvent): void
        {
            if (event.key === "Escape" && !ownsFullscreen.current && !event.defaultPrevented)
            {
                setFullscreen(false);
            }
        }

        document.addEventListener("keydown", onKeyDown);

        return (): void =>
        {
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [ dialogOpen, fullscreen ]);

    function toggleFullscreen(): void
    {
        if (fullscreen)
        {
            setFullscreen(false);
            if (ownsFullscreen.current && document.fullscreenElement === document.documentElement)
            {
                ownsFullscreen.current = false;
                document.exitFullscreen().catch(() => undefined);
            }

            return;
        }

        setFullscreen(true);
        if (document.fullscreenEnabled && document.fullscreenElement === null)
        {
            ownsFullscreen.current = true;
            document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch((): void =>
            {
                ownsFullscreen.current = false;
            });
        }
    }

    return { fullscreen, toggleFullscreen };
}
