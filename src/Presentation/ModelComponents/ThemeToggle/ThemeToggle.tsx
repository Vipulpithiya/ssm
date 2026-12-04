import { MoonOutlined, SunOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { useTheme } from "@/Presentation/Theme/Index";
import { runThemeRipple } from "./ThemeRipple";

export interface ThemeToggleProps
{
    readonly compact?: boolean;
    readonly className?: string;
}

export function ThemeToggle({ compact = false, className }: ThemeToggleProps): React.JSX.Element
{
    const { theme, toggleTheme } = useTheme();
    const dark = theme === "dark";
    const label = dark ? "Light" : "Dark";
    const accessibleLabel = `Switch to ${label.toLowerCase()} theme`;
    return (
        <Button
            aria-label={accessibleLabel}
            className={className}
            icon={dark ? <SunOutlined aria-hidden="true" /> : <MoonOutlined aria-hidden="true" />}
            shape={compact ? "circle" : "default"}
            title={accessibleLabel}
            type={compact ? "text" : "default"}
            onClick={(event): void => { void runThemeRipple(event.currentTarget, toggleTheme); }}
        >
            {compact ? null : label}
        </Button>
    );
}
