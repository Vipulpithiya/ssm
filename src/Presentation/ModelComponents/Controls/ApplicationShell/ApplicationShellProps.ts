import type { ReactNode } from "react";

/** Supported application-shell content spacing. */
export type ApplicationShellContentPadding = "none" | "compact" | "default";

/** Configures the generic full-height application shell. */
export interface ApplicationShellProps
{
    /** Main application content. */
    readonly children: ReactNode;

    /** Optional leading navigation surface. */
    readonly navigation?: ReactNode;

    /** Optional application header. */
    readonly header?: ReactNode;

    /** Optional application footer. */
    readonly footer?: ReactNode;

    /** Reports once after initial loading and all shell entrance animations finish. */
    readonly onEntranceComplete?: () => void;

    /** Main-content spacing preset. */
    readonly contentPadding?: ApplicationShellContentPadding;

    /** Optional accessible name for the main application content. */
    readonly contentAriaLabel?: string;

    /** Plays the initial chrome entrance; stable personal layouts may disable repeated entrances. */
    readonly entrance?: boolean;
}
