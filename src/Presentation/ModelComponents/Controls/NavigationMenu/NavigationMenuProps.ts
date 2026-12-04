import type { ReactNode } from "react";

/** One cross-platform navigation menu item. */
export interface NavigationMenuItem
{
    /** Stable application key. */
    readonly key: string;

    /** Visible menu label. */
    readonly label: ReactNode;

    /** Optional leading icon. */
    readonly icon?: ReactNode;

    /** Disables selection. */
    readonly disabled?: boolean;

    /** Optional nested navigation items. */
    readonly children?: readonly NavigationMenuItem[];
}

/** Supported platform navigation layouts. */
export type NavigationMenuMode = "inline" | "vertical" | "horizontal";

/** Supported platform navigation colour modes. */
export type NavigationMenuTheme = "light" | "dark";

/** Configures the shared application navigation menu. */
export interface NavigationMenuProps
{
    /** Navigation items in display order. */
    readonly items: readonly NavigationMenuItem[];

    /** Initially expanded submenu keys for uncontrolled usage. */
    readonly defaultOpenKeys?: readonly string[];

    /** Controlled expanded submenu keys. */
    readonly openKeys?: readonly string[];

    /** Currently selected item keys. */
    readonly selectedKeys?: readonly string[];

    /** Collapses inline navigation to an initial rail for text-labeled root items. */
    readonly inlineCollapsed?: boolean;

    /** Navigation layout. */
    readonly mode?: NavigationMenuMode;

    /** Navigation colour mode. */
    readonly theme?: NavigationMenuTheme;

    /** Accessible navigation landmark name. */
    readonly ariaLabel?: string;

    /** Handles leaf or parent item activation. */
    readonly onItemClick?: (key: string) => void;

    /** Handles controlled submenu expansion changes. */
    readonly onOpenKeysChange?: (keys: readonly string[]) => void;
}
