import type { DialogKind } from "./DialogProps.ts";

/** Configures the animated status icon rendered by a modal dialog. */
export interface DialogIconProps
{
    readonly color: string;

    readonly kind: DialogKind;

    readonly reducedMotion: boolean;
}
