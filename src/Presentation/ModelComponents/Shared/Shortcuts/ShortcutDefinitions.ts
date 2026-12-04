/** Shared commands that can be attached to existing controls. */
export type ShortcutCommand = "help" | "toggle-navigation" | "home" | "menu-search" | "create" | "save" | "reset" | "back";

/** One documented application shortcut. */
export interface ShortcutDefinition
{
    readonly id: ShortcutCommand | "menu-search" | "clear" | "grid-search";

    readonly label: string;

    readonly group: "Application" | "Forms" | "Grid";

    readonly keys: readonly string[];

    readonly key: string;

    readonly ctrl?: boolean;

    readonly alt?: boolean;

    readonly shift?: boolean;

    readonly description: string;
}

/** Single source for shortcut matching, button hints and help content. */
export const ShortcutDefinitions: readonly ShortcutDefinition[] = [
    { id: "help", label: "Keyboard shortcuts", group: "Application", keys: [ "F1" ], key: "F1", description: "Open this help dialog." },
    { id: "toggle-navigation", label: "Toggle navigation", group: "Application", keys: [ "Ctrl", "B" ], key: "b", ctrl: true, description: "Expand or collapse the navigation bar." },
    { id: "home", label: "Go to Home", group: "Application", keys: [ "Ctrl", "Alt", "H" ], key: "h", ctrl: true, alt: true, description: "Open the application Home page." },
    { id: "menu-search", label: "Search menus", group: "Application", keys: [ "Ctrl", "K" ], key: "k", ctrl: true, description: "Open menu search. Type, use Up/Down, then Enter to navigate." },
    { id: "create", label: "Create record", group: "Forms", keys: [ "Alt", "N" ], key: "n", alt: true, description: "Open Create when this page allows it." },
    { id: "save", label: "Save form", group: "Forms", keys: [ "Ctrl", "S" ], key: "s", ctrl: true, description: "Validate and submit the active form." },
    { id: "reset", label: "Reset form", group: "Forms", keys: [ "Alt", "R" ], key: "r", alt: true, description: "Confirm, then restore the form's original values." },
    { id: "clear", label: "Clear focused input", group: "Forms", keys: [ "Alt", "C" ], key: "c", alt: true, description: "Use the focused control's existing clear button." },
    { id: "back", label: "Close / Back", group: "Forms", keys: [ "Esc" ], key: "Escape", description: "Close the active popup, or use the editor's Back action." },
    { id: "grid-search", label: "Focus grid search", group: "Grid", keys: [ "Ctrl", "Shift", "F" ], key: "f", ctrl: true, shift: true, description: "Move focus to the current grid's search box." },
];

/** Matches exact modifiers so native editing and unrelated shortcuts are not consumed. */
export function matchesShortcut(event: KeyboardEvent, shortcut: ShortcutDefinition): boolean
{
    return event.key.toLowerCase() === shortcut.key.toLowerCase() && event.ctrlKey === (shortcut.ctrl === true) && !event.metaKey && event.altKey === (shortcut.alt === true) && event.shiftKey === (shortcut.shift === true);
}
