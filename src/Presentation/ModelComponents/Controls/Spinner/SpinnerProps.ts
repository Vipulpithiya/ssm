import type { SpinProps } from "antd";

/** Configures the shared centered Ant Design loading spinner. */
export interface SpinnerProps extends Pick<SpinProps, "description" | "fullscreen" | "size">
{
    /** Lets background work show progress without covering interactive controls. */
    readonly blocking?: boolean;
    /** Keeps a compact progress indicator beside an existing label or control. */
    readonly inline?: boolean;
}
