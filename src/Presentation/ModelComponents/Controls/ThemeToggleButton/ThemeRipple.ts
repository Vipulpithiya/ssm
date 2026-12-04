import { resolveOverlayContainer } from "#platform/shared/Overlays/ResolveOverlayContainer.ts";

const ActiveDocuments = new WeakSet<Document>();

function animationAborted(signal: AbortSignal): boolean
{
    // AbortSignal is live even when static flow analysis retains an earlier property value.
    return signal.aborted;
}

function waitForThemePaintAsync(viewport: Window, signal: AbortSignal): Promise<void>
{
    return new Promise((resolve) =>
    {
        let frame: number | null = null;
        const finish = (): void =>
        {
            if (frame !== null)
            {
                viewport.cancelAnimationFrame(frame);
            }
            signal.removeEventListener("abort", finish);
            viewport.document.removeEventListener("visibilitychange", finish);
            resolve();
        };
        signal.addEventListener("abort", finish, { once: true });
        viewport.document.addEventListener("visibilitychange", finish, { once: true });
        if (animationAborted(signal) || viewport.document.hidden)
        {
            finish();
        }
        else
        {
            frame = viewport.requestAnimationFrame((): void =>
            {
                frame = viewport.requestAnimationFrame(finish);
            });
        }
    });
}

/** Reveals a fully committed theme snapshot, with a covered-paint fallback. */
export async function runThemeRippleAsync(trigger: HTMLElement, color: "black" | "white", motionEnabled: boolean, applyTheme: () => void, signal: AbortSignal): Promise<void>
{
    const ownerDocument = trigger.ownerDocument;
    const viewport = ownerDocument.defaultView;
    if (animationAborted(signal) || ActiveDocuments.has(ownerDocument))
    {
        return;
    }
    if (viewport === null)
    {
        applyTheme();

        return;
    }

    const cover = ownerDocument.createElement("div");
    let animation: Animation | null = null;
    let transition: ViewTransition | null = null;
    const cancelAnimation = (): void =>
    {
        animation?.cancel();
        transition?.skipTransition();
    };
    ActiveDocuments.add(ownerDocument);
    ownerDocument.documentElement.setAttribute("data-platform-theme-changing", "");
    signal.addEventListener("abort", cancelAnimation, { once: true });

    try
    {
        if (!motionEnabled || typeof trigger.animate !== "function")
        {
            applyTheme();
            await waitForThemePaintAsync(viewport, signal);

            return;
        }

        const bounds = trigger.getBoundingClientRect();
        const x = Math.max(0, Math.min(viewport.innerWidth, bounds.left + bounds.width / 2));
        const y = Math.max(0, Math.min(viewport.innerHeight, bounds.top + bounds.height / 2));
        const radius = Math.ceil(Math.hypot(Math.max(x, viewport.innerWidth - x), Math.max(y, viewport.innerHeight - y)));
        const origin = `${x}px ${y}px`;
        const fullCircle = `circle(${radius}px at ${origin})`;
        if (typeof ownerDocument.startViewTransition === "function" && ownerDocument.fullscreenElement === null)
        {
            try
            {
                transition = ownerDocument.startViewTransition((): void =>
                {
                    if (!animationAborted(signal))
                    {
                        applyTheme();
                    }
                });
            }
            catch
            {
                transition = null;
            }
        }
        if (transition !== null)
        {
            try
            {
                await Promise.all([ transition.updateCallbackDone, transition.ready ]);
                if (!animationAborted(signal))
                {
                    animation = ownerDocument.documentElement.animate([ { clipPath: `circle(0px at ${origin})` }, { clipPath: fullCircle } ], { duration: 450, easing: "cubic-bezier(.2, .7, .35, 1)", fill: "both", pseudoElement: "::view-transition-new(root)" });
                    await animation.finished;
                }
            }
            catch
            {
                transition.skipTransition();
            }
            await transition.finished;

            return;
        }

        let expanded = false;
        try
        {
            cover.setAttribute("aria-hidden", "true");
            cover.setAttribute("data-platform-theme-ripple", "");
            Object.assign(cover.style, { backgroundColor: color, clipPath: fullCircle, inset: "0", pointerEvents: "auto", position: "fixed", zIndex: "2147483647" });
            resolveOverlayContainer(trigger).append(cover);
            animation = cover.animate([ { clipPath: `circle(0px at ${origin})` }, { clipPath: fullCircle } ], { duration: 450, easing: "cubic-bezier(.2, .7, .35, 1)", fill: "forwards" });
            await animation.finished;
            animation.cancel();
            expanded = true;
        }
        catch
        {
            animation?.cancel();
        }

        if (animationAborted(signal))
        {
            return;
        }

        applyTheme();
        await waitForThemePaintAsync(viewport, signal);
        if (!expanded || animationAborted(signal))
        {
            return;
        }

        try
        {
            animation = cover.animate([ { opacity: 1 }, { opacity: 0 } ], { duration: 120, easing: "ease-out", fill: "forwards" });
            await animation.finished;
        }
        catch
        {
            animation?.cancel();
        }
    }
    finally
    {
        signal.removeEventListener("abort", cancelAnimation);
        animation?.cancel();
        cover.remove();
        ownerDocument.documentElement.removeAttribute("data-platform-theme-changing");
        ActiveDocuments.delete(ownerDocument);
    }
}
