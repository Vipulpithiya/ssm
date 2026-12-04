import type { ModalProps as AntModalProps } from "antd";

/** Configures the shared generic modal with loading-safe close behavior. */
export interface ModalProps extends Omit<AntModalProps, "onCancel" | "open">
{
    readonly busy?: boolean;

    readonly onClose: () => void;

    readonly open: boolean;
}
