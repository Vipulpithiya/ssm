import { useEffect, useState } from "react";
import { usePlatformDialog } from "#platform/controls/Dialog/UsePlatformDialog.tsx";

/** State and command for whole-application fullscreen presentation. */
export interface ApplicationFullscreen
{
    /** Whether the document root is currently fullscreen. */
    readonly fullscreen: boolean;

    /** Blocks another request until the browser completes the current one. */
    readonly pending: boolean;

    /** Whether this document permits the browser fullscreen API. */
    readonly supported: boolean;

    /** Changes fullscreen and displays client-only failure feedback. */
    readonly toggleFullscreen: () => Promise<void>;
}

/** Owns whole-application fullscreen and follows exits initiated by the browser. */
export function useApplicationFullscreen(): ApplicationFullscreen
{
    const dialog = usePlatformDialog();
    const [ fullscreen, setFullscreen ] = useState(() => document.fullscreenElement === document.documentElement);
    const [ pending, setPending ] = useState(false);
    const supported = document.fullscreenEnabled;

    useEffect((): (() => void) =>
    {
        const update = (): void =>
        {
            setFullscreen(document.fullscreenElement === document.documentElement);
        };
        document.addEventListener("fullscreenchange", update);

        return (): void =>
        {
            document.removeEventListener("fullscreenchange", update);
        };
    }, []);

    async function toggleFullscreen(): Promise<void>
    {
        if (!supported || pending)
        {
            return;
        }

        setPending(true);
        try
        {
            if (document.fullscreenElement === document.documentElement)
            {
                await document.exitFullscreen();
            }
            else
            {
                await document.documentElement.requestFullscreen({ navigationUI: "hide" });
            }
        }
        catch
        {
            dialog.result({ kind: "error", title: "Full screen", message: "The browser could not change full screen mode. Please try again." });
        }
        setPending(false);
    }

    return { fullscreen, pending, supported, toggleFullscreen };
}
