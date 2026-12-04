import { ConfigProvider, Menu, type MenuProps } from "antd";
import { useMemo, useState } from "react";
import { findMenuByCode, flattenMenus, getAncestorMenuCodes, type MenuNode } from "@/Domain/Navigation/Index";
import { MenuGlyph } from "@/Presentation/ModelComponents/MenuGlyph/MenuGlyph";
import { getAccordionExpandedIds } from "./NavigationMenuAccordion";
import "./NavigationMenu.css";

export interface NavigationMenuProps
{
    readonly activeMenuCode?: string | null;
    readonly compact?: boolean;
    /** Opens every group while the menu is filtered by a search query. */
    readonly expandAll?: boolean;
    readonly menus: readonly MenuNode[];
    readonly onNavigate: (menuCode: string) => void;
}

const NavigationMenuTheme = {
    components: {
        Menu: {
            collapsedWidth: 56,
            iconMarginInlineEnd: 12,
            itemHeight: 36,
            itemMarginBlock: 2,
            itemMarginInline: 2,
        },
    },
};

function toMenuItems(
    menus: readonly MenuNode[],
    activeMenuCode: string | null,
    includeInitial: boolean,
): NonNullable<MenuProps["items"]>
{
    return menus.map((menu) =>
    {
        const icon = menu.icon ? <MenuGlyph name={menu.icon} />
            : includeInitial ? <span className="navigation-menu__initial" aria-hidden="true">{Array.from(menu.name)[0]?.toLocaleUpperCase()}</span>
                : <span className="navigation-menu__marker" aria-hidden="true" />;
        const item = { icon, key: menu.code, label: menu.name, title: menu.name };
        return menu.isLastLevel
            ? { ...item, "aria-current": menu.code === activeMenuCode ? ("page" as const) : undefined }
            : { ...item, children: toMenuItems(menu.children, activeMenuCode, false) };
    });
}

/** Renders the current branch's authorized menu in expanded or compact mode. */
export function NavigationMenu({ activeMenuCode = null, compact = false, expandAll = false, menus, onNavigate }: NavigationMenuProps): React.JSX.Element
{
    const [ expandedKeys, setExpandedKeys ] = useState<readonly string[]>(() => getAncestorMenuCodes(menus, activeMenuCode));
    const [ compactKeys, setCompactKeys ] = useState<string[]>([]);
    const items = useMemo(() => toMenuItems(menus, activeMenuCode, compact), [ activeMenuCode, compact, menus ]);
    const groupKeys = useMemo(() => flattenMenus(menus).filter((menu) => !menu.isLastLevel).map((menu) => menu.code), [ menus ]);

    const handleOpenChange = (keys: string[]): void =>
    {
        if (compact)
        {
            setCompactKeys(keys);
            return;
        }
        const expanded = new Set(expandedKeys);
        const opened = keys.find((key) => !expanded.has(key));
        setExpandedKeys(opened === undefined ? keys : getAccordionExpandedIds(menus, keys, opened));
    };

    return (
        <nav aria-label="Application navigation" className="navigation-menu">
            <ConfigProvider theme={NavigationMenuTheme}>
                <Menu
                    inlineCollapsed={compact}
                    inlineIndent={16}
                    items={items}
                    mode="inline"
                    openKeys={compact ? compactKeys : expandAll ? groupKeys : [ ...expandedKeys ]}
                    selectedKeys={activeMenuCode === null ? [] : [ activeMenuCode ]}
                    styles={{ root: { borderInlineEnd: 0 } }}
                    tooltip={{ trigger: [ "hover", "focus" ] }}
                    onClick={({ key }): void =>
                    {
                        if (findMenuByCode(menus, key)?.isLastLevel === true)
                        {
                            setCompactKeys([]);
                            onNavigate(key);
                        }
                    }}
                    onOpenChange={handleOpenChange}
                />
            </ConfigProvider>
        </nav>
    );
}
