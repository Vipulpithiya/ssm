import type { TooltipProps as AntTooltipProps } from "antd";

/** Configures an informational hint with hover, keyboard focus and hold-to-view touch behavior. */
export type TooltipProps = Omit<AntTooltipProps, "defaultOpen" | "open" | "overlay" | "trigger">;
