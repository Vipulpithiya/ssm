import { Modal as AntModal } from "antd";
import { lockOverlayMask } from "#platform/shared/Overlays/OverlaySafety.ts";
import type { ModalProps } from "./ModalProps.ts";

/** Renders the shared generic modal and prevents dismissal while busy. */
export function Modal(props: ModalProps): React.JSX.Element
{
    const { busy = false, mask, onClose, onOk, ...modalProps } = props;
    const closable = busy ? false : props.closable;
    const keyboard = busy ? false : props.keyboard;
    const lockedMask = lockOverlayMask(mask, busy);

    return (
        <AntModal
            {...modalProps}
            cancelButtonProps={{ ...props.cancelButtonProps, disabled: busy || props.cancelButtonProps?.disabled === true }}
            centered={props.centered ?? true}
            confirmLoading={busy || props.confirmLoading === true}
            destroyOnHidden={props.destroyOnHidden ?? true}
            focusable={{
                focusTriggerAfterClose: props.focusable?.focusTriggerAfterClose ?? true,
                trap: props.focusable?.trap ?? true,
            }}
            {...(closable === undefined ? {} : { closable })}
            {...(keyboard === undefined ? {} : { keyboard })}
            {...(lockedMask === undefined ? {} : { mask: lockedMask })}
            okButtonProps={{ ...props.okButtonProps, disabled: busy || props.okButtonProps?.disabled === true }}
            open={props.open}
            onCancel={(): void =>
            {
                if (!busy)
                {
                    onClose();
                }
            }}
            {...(onOk === undefined
                ? {}
                : { onOk: (event): void =>
                {
                    if (!busy)
                    {
                        onOk(event);
                    }
                } })}
        />
    );
}
