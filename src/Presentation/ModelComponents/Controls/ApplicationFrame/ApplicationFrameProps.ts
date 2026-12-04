import type { ReactNode } from "react";

/** Frames public and protected routes using the API's confirmed environment. */
export interface ApplicationFrameProps
{
    /** Environment reported by the owning profile's API; absent until loaded. */
    readonly environment?: string;

    /** Public and protected application routes. */
    readonly children: ReactNode;
}
