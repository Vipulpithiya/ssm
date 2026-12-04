import type { ReactNode, Ref } from "react";

/** Configures a portable scrollable content surface. */
export interface ScrollBarProps
{
    /** Optional native viewport ref for installed virtualization libraries. */
    readonly ref?: Ref<HTMLDivElement>;

    /** Scrollable content. */
    readonly children: ReactNode;

    /** Enables horizontal scrolling. */
    readonly horizontal?: boolean;

    /** Enables vertical scrolling. */
    readonly vertical?: boolean;

    /** Optional maximum block size before scrolling begins. */
    readonly maxHeight?: number | string;

    /** Optional accessible region name. */
    readonly ariaLabel?: string;
}
