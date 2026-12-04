import type { ReactNode } from "react";

/** Configures containment of rendering errors without prescribing application presentation. */
export interface ErrorBoundaryProps
{
    /** Gets the content whose rendering and lazy-loading errors are contained. */
    readonly children: ReactNode;

    /** Gets safe presentation that does not depend on the thrown error. */
    readonly fallback: ReactNode;
}
