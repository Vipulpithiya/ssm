import { useEffectEvent, useLayoutEffect, useRef, useState, type RefObject } from "react";

interface ApplicationShellEntrance
{
    readonly root: RefObject<HTMLDivElement | null>;

    readonly ready: boolean;

    readonly settled: boolean;
}

/** Starts the shell entrance once, after its initial fullscreen loading surfaces leave. */
export function useApplicationShellEntrance(enabled: boolean, onEntranceComplete?: () => void): ApplicationShellEntrance
{
    const root = useRef<HTMLDivElement | null>(null);
    const [ ready, setReady ] = useState(false);
    const [ settled, setSettled ] = useState(false);
    const completed = useRef(false);
    const completeEntrance = useEffectEvent((): void =>
    {
        if (!completed.current)
        {
            completed.current = true;
            setSettled(true);
            onEntranceComplete?.();
        }
    });

    useLayoutEffect((): (() => void) | undefined =>
    {
        if (ready || root.current === null)
        {
            return undefined;
        }
        const element = root.current;
        function checkReadiness(): void
        {
            const loading = Array.from(element.querySelectorAll<HTMLElement>('[data-platform-loading="fullscreen"]')).some((spinner) => spinner.getClientRects().length > 0);
            if (!loading)
            {
                setReady(true);
            }
        }
        const observer = new MutationObserver(checkReadiness);
        observer.observe(element, { childList: true, subtree: true, attributes: true, attributeFilter: [ "hidden", "style" ] });
        checkReadiness();

        return (): void =>
        {
            observer.disconnect();
        };
    }, [ ready ]);

    useLayoutEffect((): (() => void) | undefined =>
    {
        if (!ready || completed.current || root.current === null)
        {
            return undefined;
        }

        const panels = root.current.querySelectorAll<HTMLElement>(":scope > aside, :scope > div > header, :scope > div > footer");
        const animations = enabled ? Array.from(panels).flatMap((panel) => panel.getAnimations()) : [];
        if (animations.length === 0)
        {
            completeEntrance();

            return undefined;
        }

        let disposed = false;
        void Promise.allSettled(animations.map((animation) => animation.finished)).then((): void =>
        {
            if (!disposed)
            {
                completeEntrance();
            }
        });

        return (): void =>
        {
            disposed = true;
        };
    }, [ enabled, ready ]);

    return { root, ready, settled };
}
