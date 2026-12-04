import { App } from "antd";
import { useLayoutEffect } from "react";
import { registerOperationResultPresenter, splitResultMessage, type PresentResult } from "./OperationResultPresenter";
import "./OperationDialog.css";

/** Connects existing mutation callbacks to the current themed Ant Design dialog host. */
export function OperationDialogHost(): null
{
    const { modal } = App.useApp();

    useLayoutEffect(() =>
    {
        const pending = new Set<() => void>();
        const present: PresentResult = (result) => new Promise((resolve) =>
        {
            const { message, value } = splitResultMessage(result.message);
            const dialog = modal[result.severity]({
                afterClose: () =>
                {
                    pending.delete(dismiss);
                    resolve();
                },
                centered: true,
                className: "operation-dialog",
                closable: false,
                content: value === null ? undefined : <strong className="operation-dialog__value">{value}</strong>,
                focusable: { autoFocusButton: "ok", focusTriggerAfterClose: true },
                keyboard: false,
                mask: { closable: false },
                okText: "OK",
                title: message,
            });
            const dismiss = (): void =>
            {
                dialog.destroy();
                resolve();
            };
            pending.add(dismiss);
        });
        const unregister = registerOperationResultPresenter(present);

        return () =>
        {
            unregister();
            pending.forEach((dismiss) => dismiss());
        };
    }, [modal]);

    return null;
}
