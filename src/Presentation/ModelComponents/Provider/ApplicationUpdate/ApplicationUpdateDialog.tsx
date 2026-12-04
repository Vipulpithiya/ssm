import { useState } from "react";
import { ReloadOutlined } from "@ant-design/icons";
import { useApplicationUpdate, type ApplicationUpdateOptions } from "@citl/platform-core";
import { Button } from "#platform/controls/Button/Button.tsx";
import { Dialog } from "#platform/controls/Dialog/Dialog.tsx";
import { Modal } from "#platform/controls/Modal/Modal.tsx";
import { useConfirmNavigation } from "#platform/provider/Shortcuts/UseConfirmNavigation.ts";

/** Presents a deployment update using the platform dialog and existing unsaved-work guard. */
export function ApplicationUpdateDialog({ options }: { readonly options: ApplicationUpdateOptions }): React.JSX.Element | null
{
    const availableBuildId = useApplicationUpdate(options);
    const [ dismissedBuildId, setDismissedBuildId ] = useState<string | null>(null);
    const confirmNavigation = useConfirmNavigation();
    if (availableBuildId === null || availableBuildId === dismissedBuildId)
    {
        return null;
    }
    const dismiss = (): void =>
    {
        setDismissedBuildId(availableBuildId);
    };
    const reload = (): void =>
    {
        confirmNavigation(() =>
        {
            window.location.reload();
        });
    };

    return (
        <Modal open centered footer={null} mask={{ closable: false }} width={420} onClose={dismiss}>
            <Dialog kind="info" message="A new application version is available. Save any unsaved work before reloading." title="New version available">
                <Button isBlock icon={<ReloadOutlined />} size="large" variant="primary" onClick={reload}>{"Reload"}</Button>
                <Button isBlock onClick={dismiss}>{"Later"}</Button>
            </Dialog>
        </Modal>
    );
}
