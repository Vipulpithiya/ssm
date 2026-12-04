import { App, Flex, type ModalFuncProps } from "antd";
import { useCallback, useMemo, type ReactNode } from "react";
import { usePlatformUiProvider } from "#platform/provider/PlatformUiContext.ts";
import type { ResultFeedbackKind } from "#platform/shared/Feedback/FeedbackKind.ts";
import type { ConfirmationDialogOptions, PlatformDialogApi, PlatformDialogHandle, ResultDialogOptions, ValidationDialogOptions } from "./DialogApi.ts";
import { Dialog } from "./Dialog.tsx";
import { ValidationSummary } from "./ValidationSummary/ValidationSummary.tsx";

const DefaultTitles: Readonly<Record<ResultFeedbackKind, string>> = {
    error: "Error",
    info: "Information",
    success: "Success",
    warning: "Warning",
};

function createHandle(destroy: () => void): PlatformDialogHandle
{
    return { destroy };
}

function resolveResultText(options: ResultDialogOptions): { readonly message: ReactNode; readonly title: ReactNode }
{
    if (options.title !== undefined)
    {
        return { message: options.message, title: options.title };
    }
    if (typeof options.message === "string")
    {
        const separatorIndex = options.message.indexOf("|");
        if (separatorIndex >= 0)
        {
            return {
                message: options.message.substring(separatorIndex + 1).trim(),
                title: options.message.substring(0, separatorIndex).trim(),
            };
        }
    }

    return { message: options.message, title: DefaultTitles[options.kind] };
}
function createBaseProps(): Partial<ModalFuncProps>
{
    return {
        centered: true,
        closable: false,
        icon: null,
        mask: { closable: false },
        title: null,
        width: 420,
        footer: (originNode): React.JSX.Element => <Flex gap="small" justify="center">{originNode}</Flex>,
        okButtonProps: { size: "large" },
        cancelButtonProps: { size: "large" },
    };
}
/** Returns operation result dialogs backed by the current Ant Design application and theme. */
export function usePlatformDialog(): PlatformDialogApi
{
    usePlatformUiProvider();
    const { modal } = App.useApp();
    const baseProps = useMemo(() => createBaseProps(), []);

    const result = useCallback((options: ResultDialogOptions): PlatformDialogHandle =>
    {
        const resolved = resolveResultText(options);
        const dialog = modal.info({
            ...baseProps,
            content: <Dialog kind={options.kind} message={resolved.message} resultData={options.resultData} title={resolved.title} />,
            focusable: { autoFocusButton: "ok", focusTriggerAfterClose: true },
            okText: options.okText ?? "OK",
            ...(options.onOk === undefined ? {} : { onOk: options.onOk }),
        });

        return createHandle(dialog.destroy);
    }, [ baseProps, modal ]);
    const confirm = useCallback((options: ConfirmationDialogOptions): PlatformDialogHandle =>
    {
        const dialog = modal.confirm({
            ...baseProps,
            cancelText: options.cancelText ?? "Cancel",
            content: <Dialog kind="confirm" message={options.message} title={options.title} />,
            focusable: {
                autoFocusButton: options.danger === true ? "cancel" : "ok",
                focusTriggerAfterClose: true,
            },
            okButtonProps: {
                ...baseProps.okButtonProps,
                ...(options.danger === true ? { danger: true } : {}),
            },
            okText: options.confirmText ?? "OK",
            ...(options.onCancel === undefined ? {} : { onCancel: options.onCancel }),
            ...(options.onConfirm === undefined ? {} : { onOk: options.onConfirm }),
        });

        return createHandle(dialog.destroy);
    }, [ baseProps, modal ]);

    const validation = useCallback((options: ValidationDialogOptions): PlatformDialogHandle =>
    {
        const dialog = modal.error({
            ...baseProps,
            content: (
                <Dialog kind="error" title={options.title ?? "Validation Errors"}>
                    <ValidationSummary issues={options.issues} />
                </Dialog>
            ),
            focusable: { autoFocusButton: "ok", focusTriggerAfterClose: true },
            okText: options.okText ?? "OK",
            width: 450,
        });

        return createHandle(dialog.destroy);
    }, [ baseProps, modal ]);

    return useMemo<PlatformDialogApi>(() => ({
        confirm,
        result,
        validation,
    }), [ confirm, result, validation ]);
}
