import type { ReactNode } from "react";

/** Supplies feature-owned selection controls to the shared matrix toolbar. */
export interface SelectionMatrixToolbarProps
{
    /** Gets the selection action buttons. */
    readonly actions: ReactNode;

    /** Gets the search control. */
    readonly search: ReactNode;

    /** Gets the current selection status. */
    readonly status: ReactNode;

    /** Gets whether the feature is refreshing its current data. */
    readonly isRefreshing: boolean;
}
