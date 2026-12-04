/** Keeps overlays inside native fullscreen while preserving ordinary host configuration. */
export function resolveOverlayContainer(triggerNode?: HTMLElement, fallback?: (triggerNode?: HTMLElement) => HTMLElement): HTMLElement
{
    const ownerDocument = triggerNode?.ownerDocument ?? document;
    const fullscreen = ownerDocument.fullscreenElement;
    if (fullscreen instanceof HTMLElement && fullscreen !== ownerDocument.documentElement)
    {
        return fullscreen;
    }

    return fallback?.(triggerNode) ?? ownerDocument.body;
}
