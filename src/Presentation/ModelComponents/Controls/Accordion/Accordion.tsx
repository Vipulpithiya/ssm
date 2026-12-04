import { Collapse } from "antd";
import type { AccordionProps } from "./AccordionProps.ts";

/** Renders collapsible panels with one active section at a time. */
export function Accordion({ activeKey, defaultActiveKey, onChange, ...props }: AccordionProps): React.JSX.Element
{
    return <Collapse {...props} accordion
        {...(activeKey === undefined ? {} : { activeKey: activeKey === null ? [] : String(activeKey) })}
        {...(defaultActiveKey === undefined ? {} : { defaultActiveKey: String(defaultActiveKey) })}
        onChange={(keys) => onChange?.(keys[0] ?? null)} />;
}
