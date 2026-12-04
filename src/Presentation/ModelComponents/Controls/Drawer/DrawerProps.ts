import type { DrawerProps as AntDrawerProps } from "antd";

/** Configures the shared responsive drawer with loading-safe close behavior. */
export interface DrawerProps extends Omit<AntDrawerProps, "onClose" | "open">
{
    readonly busy?: boolean;

    readonly mobileSize?: AntDrawerProps["size"];

    readonly onClose: () => void;

    readonly open: boolean;
}
