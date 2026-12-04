import type { PopoverProps } from "antd";

/** Configures a rich hover panel that also uses hold-to-view touch activation. */
export type HoverPopoverProps = Omit<PopoverProps, "defaultOpen" | "open" | "trigger">;
