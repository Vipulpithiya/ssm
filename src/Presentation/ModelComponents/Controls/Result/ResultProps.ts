import type { ReactNode } from "react";

/** Supported cross-platform result states. */
export type ResultStatus = "success" | "error" | "info" | "warning" | "403" | "404" | "500";

/** Configures the shared platform result state. */
export interface ResultProps
{
    /** Visual result status. */
    readonly status?: ResultStatus;

    /** Primary result heading. */
    readonly title?: ReactNode;

    /** Supporting result detail. */
    readonly subTitle?: ReactNode;

    /** Optional application actions. */
    readonly extra?: ReactNode;

    /** Optional renderer-specific status artwork. */
    readonly icon?: ReactNode;

    /** Announces important state changes to assistive technology. */
    readonly live?: "off" | "polite" | "assertive";
}
