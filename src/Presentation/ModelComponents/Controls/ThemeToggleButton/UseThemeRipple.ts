import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { runThemeRippleAsync } from "./ThemeRipple.ts";

interface ThemeRippleState
{
    readonly busy: boolean;

    readonly toggleAsync: (trigger: HTMLElement) => Promise<void>;
}

/** Keeps manual theme transitions scoped to the mounted button. */
export function useThemeRipple(toggleMode: () => void, isDark: boolean, motionEnabled: boolean): ThemeRippleState
{
    const active = useRef<AbortController | null>(null);
    const [ busy, setBusy ] = useState(false);
    useEffect((): (() => void) =>
    {
        return (): void => active.current?.abort();
    }, []);

    async function toggleAsync(trigger: HTMLElement): Promise<void>
    {
        if (active.current !== null)
        {
            return;
        }
        const controller = new AbortController();
        active.current = controller;
        setBusy(true);
        try
        {
            await runThemeRippleAsync(trigger, isDark ? "white" : "black", motionEnabled, (): void =>
            {
                flushSync(toggleMode);
            }, controller.signal);
        }
        finally
        {
            active.current = null;
            if (!controller.signal.aborted)
            {
                setBusy(false);
            }
        }
    }

    return { busy, toggleAsync };
}
