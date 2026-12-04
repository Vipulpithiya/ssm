import { useEffect, useState, type ReactNode } from "react";
import { ShortcutHelp } from "#platform/controls/ShortcutHelp/ShortcutHelp.tsx";
import { usePlatformDialog } from "#platform/controls/Dialog/UsePlatformDialog.tsx";
import { matchesShortcut, ShortcutDefinitions, type ShortcutCommand } from "#platform/shared/Shortcuts/ShortcutDefinitions.ts";
import { ShortcutCommandContext } from "#platform/shared/Shortcuts/ShortcutCommandContext.ts";
import type { PlatformDialogApi } from "#platform/controls/Dialog/DialogApi.ts";
import { clearShortcutInput, focusShortcutGridSearch, isShortcutButtonEnabled, shortcutButton, shortcutOverlay } from "#platform/shared/Shortcuts/ShortcutTargets.ts";

function isEditing(target: EventTarget | null): boolean
{
    return target instanceof Element && target.closest('input,textarea,[contenteditable="true"],[role="combobox"]') !== null;
}

function ignoreShortcutEvent(event: KeyboardEvent): boolean
{
    return !(event instanceof KeyboardEvent) || event.defaultPrevented || event.isComposing || event.getModifierState("AltGraph");
}

function preserveControlKeys(event: KeyboardEvent, command: string): boolean
{
    return command === "back" && (isEditing(event.target) || event.target instanceof Element && event.target.closest('[role="grid"]') !== null) || command === "toggle-navigation" && event.target instanceof Element && event.target.closest('[contenteditable="true"]') !== null;
}

function activateCommand(command: string, activate: () => void, dialog: PlatformDialogApi): void
{
    if (command === "reset")
    {
        dialog.confirm({ title: "Reset this form?", message: "Unsaved changes will be discarded.", confirmText: "Continue", onConfirm: activate });
    }
    else
    {
        activate();
    }
}

/** Installs one scoped application listener while existing controls retain their own behavior. */
export function ShortcutManager({ children }: { readonly children: ReactNode }): React.JSX.Element
{
    const [ open, setOpen ] = useState(false);
    const [ commands ] = useState(() => new Map<ShortcutCommand, () => void>());
    const dialog = usePlatformDialog();
    useEffect(() =>
    {
        const handleKey = (event: KeyboardEvent): void =>
        {
            if (ignoreShortcutEvent(event))
            {
                return;
            }
            const shortcut = ShortcutDefinitions.find((item): boolean => matchesShortcut(event, item));
            if (shortcut === undefined)
            {
                return;
            }
            if (event.repeat)
            {
                event.preventDefault();

                return;
            }
            if (shortcut.id === "help")
            {
                event.preventDefault();
                setOpen(true);

                return;
            }
            const overlay = shortcutOverlay();
            if (shortcut.id === "clear")
            {
                if (clearShortcutInput())
                {
                    event.preventDefault();
                }

                return;
            }
            if (open || overlay !== undefined)
            {
                if (shortcut.id === "menu-search")
                {
                    event.preventDefault();
                }

                return;
            }
            if (shortcut.id === "grid-search")
            {
                if (focusShortcutGridSearch())
                {
                    event.preventDefault();
                }

                return;
            }
            if (preserveControlKeys(event, shortcut.id))
            {
                return;
            }
            const registered = commands.get(shortcut.id);
            const registeredCommand = shortcut.id;
            if (registered !== undefined)
            {
                event.preventDefault();
                activateCommand(shortcut.id, (): void =>
                {
                    if (commands.get(registeredCommand) === registered)
                    {
                        registered();
                    }
                }, dialog);

                return;
            }
            const button = shortcutButton(shortcut.id);
            if (button === undefined)
            {
                return;
            }
            event.preventDefault();
            if (!isShortcutButtonEnabled(button))
            {
                return;
            }
            const activate = (): void =>
            {
                if (isShortcutButtonEnabled(button))
                {
                    button.click();
                }
            };
            activateCommand(shortcut.id, activate, dialog);
        };
        const handleHelpClick = (event: MouseEvent): void =>
        {
            const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("button[data-platform-command]") : null;
            if (button === null || !isShortcutButtonEnabled(button))
            {
                return;
            }
            if (button.dataset["platformCommand"] === "help")
            {
                setOpen(true);
            }
        };
        document.addEventListener("keydown", handleKey);
        document.addEventListener("click", handleHelpClick, true);

        return (): void =>
        {
            document.removeEventListener("keydown", handleKey);
            document.removeEventListener("click", handleHelpClick, true);
        };
    }, [ commands, dialog, open ]);

    return <ShortcutCommandContext value={commands}>{children}<ShortcutHelp open={open} onClose={(): void =>
    {
        setOpen(false);
    }} /></ShortcutCommandContext>;
}
