import { useCallback } from "react";
import { usePlatformDialog } from "#platform/controls/Dialog/UsePlatformDialog.tsx";
import { isShortcutButtonEnabled, shortcutButton } from "#platform/shared/Shortcuts/ShortcutTargets.ts";

/** Confirms navigation away from an editable form using the existing Reset action state. */
export function useConfirmNavigation(): (navigate: () => void) => void
{
    const dialog = usePlatformDialog();

    return useCallback((navigate: () => void): void =>
    {
        const reset = shortcutButton("reset");
        if (reset !== undefined && isShortcutButtonEnabled(reset))
        {
            dialog.confirm({ title: "Leave this page?", message: "Unsaved changes will be discarded.", confirmText: "Continue", onConfirm: navigate });
        }
        else
        {
            navigate();
        }
    }, [ dialog ]);
}
