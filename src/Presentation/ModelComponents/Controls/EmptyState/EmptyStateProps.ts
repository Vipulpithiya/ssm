import type { ReactNode } from "react";

/** Configures a common empty state. */
export interface EmptyStateProps
{
    readonly actions?: ReactNode;

    readonly description?: ReactNode;

    readonly image?: ReactNode;
}
