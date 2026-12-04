import { Spin } from "antd";
import type { SpinnerProps } from "./SpinnerProps.ts";

/** Centers loading states while preserving compact inline progress and fullscreen readiness. */
export function Spinner({ blocking = true, description, fullscreen = false, inline = false, size }: SpinnerProps): React.JSX.Element
{
    return (
        <output aria-live="polite" data-platform-loading={fullscreen ? "fullscreen" : undefined} style={fullscreen ? undefined : {
            alignItems: "center",
            display: inline ? "inline-flex" : "flex",
            flex: inline ? undefined : 1,
            justifyContent: "center",
            minHeight: inline ? undefined : 160,
            width: inline ? undefined : "100%",
        }}>
            <Spin description={description} fullscreen={fullscreen} size={size ?? (fullscreen ? "large" : undefined)}
                styles={fullscreen ? { root: { zIndex: 1600, pointerEvents: blocking ? undefined : "none" } } : undefined} />
        </output>
    );
}
