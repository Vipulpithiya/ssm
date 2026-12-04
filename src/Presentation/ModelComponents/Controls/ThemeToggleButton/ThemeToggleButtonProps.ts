import type { ButtonProps } from "antd";

/** Configures the default theme-toggle renderer. */
export interface ThemeToggleButtonProps
{
    readonly lightModeLabel?: string;

    readonly darkModeLabel?: string;

    readonly size?: ButtonProps["size"];
}
