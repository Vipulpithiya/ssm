import { theme } from "antd";
import { useContext, useState } from "react";
import { ShortcutCommandContext } from "#platform/shared/Shortcuts/ShortcutCommandContext.ts";
import { Modal } from "#platform/controls/Modal/Modal.tsx";
import { Button } from "#platform/controls/Button/Button.tsx";
import { SearchBox } from "#platform/controls/SearchBox/SearchBox.tsx";
import { ShortcutDefinitions, type ShortcutDefinition } from "#platform/shared/Shortcuts/ShortcutDefinitions.ts";
import { isShortcutButtonEnabled, shortcutButton } from "#platform/shared/Shortcuts/ShortcutTargets.ts";
import { createSearchTokens, createSearchText, matchesSearchText } from "#platform/shared/Search/SearchEngine.ts";
import type { ShortcutHelpProps } from "./ShortcutHelpProps.ts";

function pageAvailability(command: string, registered: boolean): string | null
{
    if (registered || typeof document === "undefined" || [ "help", "clear", "grid-search" ].includes(command))
    {
        return null;
    }
    const button = shortcutButton(command);

    return button !== undefined && isShortcutButtonEnabled(button) ? null : "Unavailable on this page";
}

/** Displays readable command descriptions with theme-aware keyboard keycaps. */
export function ShortcutHelp(props: ShortcutHelpProps): React.JSX.Element
{
    const { token } = theme.useToken();
    const commands = useContext(ShortcutCommandContext);
    const [ search, setSearch ] = useState("");
    const tokens = createSearchTokens(search);
    const shortcuts = ShortcutDefinitions.filter((item): boolean => matchesSearchText(createSearchText([ item.label, item.description, ...item.keys ]), tokens));
    const groups = new Map<ShortcutDefinition["group"], ShortcutDefinition[]>();
    for (const shortcut of shortcuts)
    {
        const group = groups.get(shortcut.group) ?? [];
        group.push(shortcut);
        groups.set(shortcut.group, group);
    }

    return (
        <Modal open={props.open} onClose={props.onClose} title="Keyboard shortcuts" width={640} footer={<Button onClick={props.onClose}>{"Close"}</Button>}>
            <SearchBox ariaLabel="Search keyboard shortcuts" placeholder="Search shortcuts" value={search} onChange={setSearch} />
            <div style={{ maxHeight: "60dvh", overflowY: "auto", marginTop: token.margin }}>
                {shortcuts.length === 0 ? <p>{"No shortcuts match your search."}</p> : null}
                {([ "Application", "Forms", "Grid" ] as const).map((group) => (
                    <section key={group} aria-label={group}>
                        {groups.has(group) ? <h3 style={{ fontSize: token.fontSize, color: token.colorTextSecondary }}>{group}</h3> : null}
                        {(groups.get(group) ?? []).map((item) => (
                            <div key={item.id} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: token.marginXS, justifyContent: "space-between", paddingBlock: token.paddingSM, borderBottom: `${token.lineWidth}px solid ${token.colorBorderSecondary}` }}>
                                <div style={{ flex: "1 1 240px" }}><strong>{item.label}</strong><div style={{ color: token.colorTextSecondary, fontSize: token.fontSizeSM }}>{item.description}</div><small style={{ color: token.colorTextTertiary }}>{pageAvailability(item.id, item.id !== "clear" && item.id !== "grid-search" && commands?.has(item.id) === true)}</small></div>
                                <span aria-label={item.keys.join(" plus ")} style={{ display: "inline-flex", gap: token.marginXXS }}>
                                    {item.keys.map((key) => <kbd key={key} style={{ background: token.colorFillAlter, border: `${token.lineWidth}px solid ${token.colorBorder}`, borderRadius: token.borderRadiusSM, padding: "2px 7px", fontFamily: token.fontFamilyCode }}>{key}</kbd>)}
                                </span>
                            </div>
                        ))}
                    </section>
                ))}
                <h3 style={{ fontSize: token.fontSize, color: token.colorTextSecondary }}>{"Standard control keys"}</h3>
                <div style={{ display: "flex", flexWrap: "wrap", gap: token.marginXXS }}>
                    {[ "Tab", "Shift", "Enter", "Space", "↑", "↓", "←", "→" ].map((key) => <kbd key={key} style={{ background: token.colorFillAlter, border: `${token.lineWidth}px solid ${token.colorBorder}`, borderRadius: token.borderRadiusSM, padding: "2px 7px", fontFamily: token.fontFamilyCode }}>{key}</kbd>)}
                </div>
                <p style={{ color: token.colorTextSecondary, fontSize: token.fontSizeSM }}>{"Tab / Shift+Tab move between controls. Enter or Space activates the focused button. In a grid, arrow keys move between cells, Shift+arrows extend selection, and Ctrl+A selects cells. Shortcuts apply only where the action is available. Browser refresh remains Ctrl+R."}</p>
            </div>
        </Modal>
    );
}
