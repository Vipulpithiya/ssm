import type { CollapseProps } from "antd";

/** Configures the controlled or default panel selection for the accordion. */
export interface AccordionProps extends Omit<CollapseProps, "accordion" | "activeKey" | "defaultActiveKey" | "onChange">
{
    readonly activeKey?: string | number | null;

    readonly defaultActiveKey?: string | number;

    readonly onChange?: (activeKey: string | null) => void;
}
