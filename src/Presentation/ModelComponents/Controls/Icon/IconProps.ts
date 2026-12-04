import type { ReactElement } from "react";

/** Configures one platform icon wrapper. */
export interface IconProps
{
    /** Ant Design icon element rendered by the React adapter. */
    readonly children: ReactElement;

    /** Accessible name; omit for decorative icons. */
    readonly ariaLabel?: string;
}
