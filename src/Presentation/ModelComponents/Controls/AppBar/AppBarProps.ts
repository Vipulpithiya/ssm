import type { ReactNode } from "react";

/** Supported application-bar placements. */
export type AppBarPlacement = "top" | "bottom";

/** Configures the shared application bar. */
export interface AppBarProps
{
    /** Optional leading content such as navigation actions. */
    readonly leading?: ReactNode;

    /** Main application-bar content. */
    readonly children?: ReactNode;

    /** Optional trailing actions. */
    readonly trailing?: ReactNode;

    /** Places the bar at the top or bottom of its shell. */
    readonly placement?: AppBarPlacement;

    /** Uses compact horizontal spacing. */
    readonly compact?: boolean;

    /** Optional landmark label. */
    readonly ariaLabel?: string;
}
