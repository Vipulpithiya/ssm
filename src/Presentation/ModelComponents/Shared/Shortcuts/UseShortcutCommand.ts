import { useContext, useLayoutEffect } from "react";
import { ShortcutCommandContext } from "./ShortcutCommandContext.ts";
import type { ShortcutCommand } from "./ShortcutDefinitions.ts";

/** Registers an active command without requiring a hidden or visible button. */
export function useShortcutCommand(command: ShortcutCommand, execute: (() => void) | null): void
{
    const commands = useContext(ShortcutCommandContext);
    useLayoutEffect(() =>
    {
        if (commands === null || execute === null)
        {
            return undefined;
        }
        commands.set(command, execute);

        return (): void =>
        {
            if (commands.get(command) === execute)
            {
                commands.delete(command);
            }
        };
    }, [ command, commands, execute ]);
}
