import type { ReactNode } from "react";

/** Defines the routed page identity and its content. */
export interface PageTransitionProps
{
    readonly navigationKey: string;

    /** Fades an immediately mounted page in without deferring its render. */
    readonly appear?: boolean;

    readonly children: ReactNode;
}
