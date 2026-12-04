import { useCallback, useEffect, useRef, useState, type HTMLAttributes, type ReactNode } from "react";

interface HintTrigger
{
    readonly open: boolean;

    readonly trigger: ReactNode;

    readonly onOpenChange: (open: boolean) => void;
}

/** Shares hold-to-view touch behavior without intercepting ordinary taps or scrolling. */
export function useHintTrigger(children: ReactNode, onOpenChange?: (open: boolean) => void): HintTrigger
{
    const [ open, setOpen ] = useState(false);
    const touch = useRef(false);
    const pressed = useRef(false);
    const suppressClickUntil = useRef(0);
    const cleanup = useRef<() => void>(() => undefined);
    const changeOpen = useCallback((next: boolean): void =>
    {
        setOpen(next);
        onOpenChange?.(next);
    }, [ onOpenChange ]);

    useEffect((): (() => void) => (): void =>
    {
        cleanup.current();
    }, []);

    const triggerProps: HTMLAttributes<HTMLSpanElement> = {
        // An empty title prevents native callouts and nested Button shortcut hints.
        title: "",
        style: { display: "inline-flex", alignItems: "center", maxWidth: "100%", verticalAlign: "middle", userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none" },
        onPointerEnter: (event): void =>
        {
            touch.current = event.pointerType !== "mouse";
        },
        onPointerDownCapture: (event): void =>
        {
            cleanup.current();
            suppressClickUntil.current = 0;
            touch.current = event.pointerType !== "mouse";
            if (touch.current)
            {
                changeOpen(false);
            }
            if (!touch.current || !event.isPrimary || event.defaultPrevented)
            {
                return;
            }

            pressed.current = true;
            const { clientX, clientY, pointerId } = event;
            const ownerDocument = event.currentTarget.ownerDocument;
            const ownerWindow = ownerDocument.defaultView;
            const finish = (): void =>
            {
                cleanup.current();
                if (suppressClickUntil.current > 0)
                {
                    suppressClickUntil.current = Date.now() + 800;
                }
                changeOpen(false);
            };
            const release = (pointer: PointerEvent): void =>
            {
                if (pointer.pointerId === pointerId)
                {
                    finish();
                }
            };
            const move = (pointer: PointerEvent): void =>
            {
                if (pointer.pointerId === pointerId && Math.hypot(pointer.clientX - clientX, pointer.clientY - clientY) > 8)
                {
                    finish();
                }
            };
            const hide = (): void =>
            {
                if (ownerDocument.hidden)
                {
                    finish();
                }
            };
            const timer = window.setTimeout((): void =>
            {
                suppressClickUntil.current = Number.POSITIVE_INFINITY;
                changeOpen(true);
            }, 500);
            ownerDocument.addEventListener("pointerup", release, true);
            ownerDocument.addEventListener("pointercancel", release, true);
            ownerDocument.addEventListener("pointermove", move, { capture: true, passive: true });
            ownerDocument.addEventListener("scroll", finish, { capture: true, passive: true });
            ownerDocument.addEventListener("visibilitychange", hide);
            ownerWindow?.addEventListener("blur", finish);
            cleanup.current = (): void =>
            {
                pressed.current = false;
                window.clearTimeout(timer);
                ownerDocument.removeEventListener("pointerup", release, true);
                ownerDocument.removeEventListener("pointercancel", release, true);
                ownerDocument.removeEventListener("pointermove", move, true);
                ownerDocument.removeEventListener("scroll", finish, true);
                ownerDocument.removeEventListener("visibilitychange", hide);
                ownerWindow?.removeEventListener("blur", finish);
                cleanup.current = (): undefined => undefined;
            };
        },
        onFocusCapture: (event): void =>
        {
            if (!pressed.current && event.target instanceof HTMLElement && event.target.matches(":focus-visible"))
            {
                touch.current = false;
            }
        },
        onKeyDownCapture: (event): void =>
        {
            touch.current = false;
            suppressClickUntil.current = 0;
            if (event.key === "Escape")
            {
                cleanup.current();
                changeOpen(false);
            }
        },
        onClickCapture: (event): void =>
        {
            if (event.detail !== 0 && Date.now() <= suppressClickUntil.current)
            {
                suppressClickUntil.current = 0;
                event.preventDefault();
                event.stopPropagation();

                return;
            }

            suppressClickUntil.current = 0;
        },
        onContextMenuCapture: (event): void =>
        {
            if (touch.current)
            {
                event.preventDefault();
                event.stopPropagation();

                return;
            }

        },
    };
    const trigger = <span {...triggerProps}>{children}</span>;

    return { open, trigger, onOpenChange: (next: boolean): void =>
    {
        if (!touch.current)
        {
            changeOpen(next);
        }
    } };
}
