import { Popover } from "antd";
import { useHintTrigger } from "#platform/controls/Tooltip/UseHintTrigger.tsx";
import type { HoverPopoverProps } from "./HoverPopoverProps.ts";

/** Shares tooltip gestures while retaining a rich panel's existing layout and desktop controls. */
export function HoverPopover({ children, onOpenChange, ...props }: HoverPopoverProps): React.JSX.Element
{
    const hint = useHintTrigger(children, onOpenChange);

    return <Popover {...props} onOpenChange={hint.onOpenChange} open={hint.open} trigger={[ "hover", "focus" ]}>{hint.trigger}</Popover>;
}
