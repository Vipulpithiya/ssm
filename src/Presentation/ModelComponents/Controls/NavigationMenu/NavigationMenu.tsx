import { Menu, theme as antTheme, type GlobalToken, type MenuProps } from "antd";
import { useMemo } from "react";
import type { NavigationMenuItem, NavigationMenuProps } from "./NavigationMenuProps.ts";

function toAntItems(items: readonly NavigationMenuItem[], collapsed: boolean, popupHeadings: boolean, token: GlobalToken, root = true): NonNullable<MenuProps["items"]>
{
    return items.map((item) =>
    {
        const name = typeof item.label === "string" ? item.label.trim() : null;
        const initial = collapsed && root && name !== null && name.length > 0 ? Array.from(name)[0]?.toUpperCase() : null;
        const icon = initial === null ? item.icon : <span aria-hidden="true" style={{ display: "inline-flex", fontWeight: token.fontWeightStrong, justifyContent: "center", width: "1em" }}>{initial}</span>;
        const children = item.children === undefined ? undefined : toAntItems(item.children, collapsed, popupHeadings, token, false);

        return {
            ...(children === undefined ? {} : { children: popupHeadings ? [ { type: "group" as const, label: <span style={{ color: token.colorText, fontWeight: token.fontWeightStrong }}>{item.label}</span>, children } ] : children }),
            ...(item.disabled === undefined ? {} : { disabled: item.disabled }),
            ...(icon === undefined ? {} : { icon }),
            ...(name === null ? {} : { "aria-label": name, title: name }),
            key: item.key,
            label: item.label,
        };
    });
}

/** Renders an accessible Ant Design menu behind the CITL navigation contract. */
export function NavigationMenu({ ariaLabel = "Application navigation", defaultOpenKeys, inlineCollapsed = false, items, mode = "inline", onItemClick, onOpenKeysChange, openKeys, selectedKeys, theme = "light" }: NavigationMenuProps): React.JSX.Element
{
    const { token } = antTheme.useToken();
    const menuItems = useMemo(() => toAntItems(items, inlineCollapsed, inlineCollapsed || mode !== "inline", token), [ inlineCollapsed, items, mode, token ]);

    return (
        <nav aria-label={ariaLabel}>
            <Menu
                {...(defaultOpenKeys === undefined ? {} : { defaultOpenKeys: [ ...defaultOpenKeys ] })}
                inlineCollapsed={inlineCollapsed}
                items={menuItems}
                mode={mode}
                {...(openKeys === undefined ? {} : { openKeys: [ ...openKeys ] })}
                {...(selectedKeys === undefined ? {} : { selectedKeys: [ ...selectedKeys ] })}
                theme={theme}
                styles={{ root: { borderInlineEnd: 0 } }}
                triggerSubMenuAction={inlineCollapsed ? "click" : "hover"}
                tooltip={{ trigger: [ "hover", "focus" ] }}
                onClick={({ key }): void =>
                {
                    onItemClick?.(key);
                }}
                onOpenChange={(keys): void =>
                {
                    onOpenKeysChange?.(keys);
                }}
            />
        </nav>
    );
}
