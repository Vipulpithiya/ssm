import type { ReactNode } from "react";

/** Configures the generic responsive authentication shell. */
export interface AuthenticationShellProps
{
    /** Authentication page content. */
    readonly children: ReactNode;

    /** Trusted application name displayed above the page heading. */
    readonly applicationName: string;

    /** Primary page heading. */
    readonly title: ReactNode;

    /** Supporting page description. */
    readonly description?: ReactNode;

    /** Identifier referenced by the main landmark. */
    readonly headingId: string;

    /** Optional trusted application logo source. */
    readonly logoSource?: string;

    /** Optional logo alternative text; defaults to the application name. */
    readonly logoAlternativeText?: string;

    /** Optional top-right actions; defaults to the platform theme toggle. */
    readonly actions?: ReactNode;

    /** Optional application credits or support details. */
    readonly footer?: ReactNode;
}
