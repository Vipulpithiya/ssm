import { Tooltip as AntTooltip } from "antd";
import { useHintTrigger } from "./UseHintTrigger.tsx";
import type { TooltipProps } from "./TooltipProps.ts";

/** Keeps Ant Design presentation while owning touch activation and dismissal. */
export function Tooltip({ children, onOpenChange, ...props }: TooltipProps): React.JSX.Element
{
    const hint = useHintTrigger(children, onOpenChange);
    const canShow = props.disabled !== true && props.title !== null && props.title !== undefined && props.title !== "" && props.title !== false;

    return <AntTooltip {...props} onOpenChange={hint.onOpenChange} open={canShow && hint.open} trigger={[ "hover", "focus" ]}>{canShow ? hint.trigger : children}</AntTooltip>;
}
