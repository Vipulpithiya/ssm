/** Represents the Ant Design mask shapes used by modal-style overlays. */
export type OverlayMask = boolean | { readonly closable?: boolean } | undefined;

/** Prevents mask dismissal while an overlay owns a protected operation. */
export function lockOverlayMask<TMask extends OverlayMask>(mask: TMask, busy: boolean): TMask | { readonly closable: false }
{
    if (!busy || mask === false)
    {
        return mask;
    }

    return typeof mask === "object" ? { ...mask, closable: false } : { closable: false };
}
