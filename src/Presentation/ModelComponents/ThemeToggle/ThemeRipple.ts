import { flushSync } from "react-dom";

const ActiveDocuments = new WeakSet<Document>();
const NewSnapshot = "::view-transition-new(root)";
const RootSnapshotPseudos = new Set([ "::view-transition-group(root)", "::view-transition-old(root)", NewSnapshot ]);

export async function runThemeRipple(button: HTMLElement, toggleTheme: () => void): Promise<void>
{
    const ownerDocument = button.ownerDocument;
    const viewport = ownerDocument.defaultView;
    const root = ownerDocument.documentElement;
    if (ActiveDocuments.has(ownerDocument)) return;
    if (viewport === null || ownerDocument.hidden || ownerDocument.fullscreenElement
        || typeof ownerDocument.startViewTransition !== "function" || typeof root.animate !== "function"
        || viewport.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
    {
        toggleTheme();
        return;
    }

    const bounds = button.getBoundingClientRect();
    const x = Math.max(0, Math.min(viewport.innerWidth, bounds.left + bounds.width / 2));
    const y = Math.max(0, Math.min(viewport.innerHeight, bounds.top + bounds.height / 2));
    const radius = Math.ceil(Math.hypot(Math.max(x, viewport.innerWidth - x), Math.max(y, viewport.innerHeight - y)));
    const center = `${x}px ${y}px`;

    let transition: ViewTransition;
    try
    {
        transition = ownerDocument.startViewTransition(() => flushSync(toggleTheme));
    }
    catch
    {
        toggleTheme();
        return;
    }

    ActiveDocuments.add(ownerDocument);
    const finished = transition.finished.catch(() => undefined);
    try
    {
        await Promise.all([ transition.ready, transition.updateCallbackDone ]);
        // Cancel the browser's crossfade and blend animations before revealing the new snapshot.
        for (const animation of ownerDocument.getAnimations())
        {
            const effect = animation.effect;
            if (effect instanceof KeyframeEffect && effect.pseudoElement && RootSnapshotPseudos.has(effect.pseudoElement))
            {
                animation.cancel();
            }
        }

        root.animate({ clipPath: [ `circle(0px at ${center})`, `circle(${radius}px at ${center})` ] }, {
            duration: 450,
            easing: "cubic-bezier(.2, .7, .35, 1)",
            fill: "backwards",
            pseudoElement: NewSnapshot,
        });
    }
    catch
    {
        transition.skipTransition();
    }
    finally
    {
        await finished;
        ActiveDocuments.delete(ownerDocument);
    }
}
