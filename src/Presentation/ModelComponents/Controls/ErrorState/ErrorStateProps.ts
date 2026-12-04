import type { ReactNode } from "react";

/** Configures a common error state. */
export interface ErrorStateProps
{
    readonly actions?: ReactNode;

    readonly description?: ReactNode;

    /** Fills and centers within the available parent content area. */
    readonly fill?: boolean;

    readonly title: ReactNode;
}
