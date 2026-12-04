import { theme } from "antd";
import type { ScrollBarProps } from "./ScrollBarProps.ts";

/** Renders a theme-aware browser scroll surface behind the platform contract. */
export function ScrollBar({ ariaLabel, children, horizontal = false, maxHeight, ref, vertical = true }: ScrollBarProps): React.JSX.Element
{
    const { token } = theme.useToken();

    return (
        <div
            ref={ref}
            aria-label={ariaLabel}
            role={ariaLabel === undefined ? undefined : "region"}
            style={{
                maxHeight,
                overflowX: horizontal ? "auto" : "hidden",
                overflowY: vertical ? "auto" : "hidden",
                scrollbarColor: `${token.colorTextTertiary} transparent`,
                scrollbarWidth: "thin",
            }}
        >
            {children}
        </div>
    );
}
