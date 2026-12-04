import type { IconProps } from "./IconProps.ts";

/** Normalizes icon accessibility without exposing application code to renderer details. */
export function Icon({ ariaLabel, children }: IconProps): React.JSX.Element
{
    const decorative = ariaLabel === undefined;

    return (
        <span aria-hidden={decorative ? "true" : undefined} aria-label={ariaLabel} role={decorative ? undefined : "img"}>
            {children}
        </span>
    );
}
