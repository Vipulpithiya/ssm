import { MoonOutlined, SunOutlined } from "@ant-design/icons";
import { Button, theme } from "antd";
import { Tooltip } from "#platform/controls/Tooltip/Tooltip.tsx";
import { useReducedMotion } from "#platform/shared/Accessibility/UseReducedMotion.ts";
import { ThemeModes } from "#platform/theme/ThemeMode.ts";
import { usePlatformTheme } from "#platform/theme/UsePlatformTheme.ts";
import type { ThemeToggleButtonProps } from "./ThemeToggleButtonProps.ts";
import { useThemeRipple } from "./UseThemeRipple.ts";

/** Renders an accessible default button while keeping theme behavior in the headless context. */
export function ThemeToggleButton(props: ThemeToggleButtonProps): React.JSX.Element
{
    const { resolvedMode, toggleMode } = usePlatformTheme();
    const { token } = theme.useToken();
    const reducedMotion = useReducedMotion();
    const isDark = resolvedMode === ThemeModes.Dark;
    const { busy, toggleAsync } = useThemeRipple(toggleMode, isDark, token.motion && !reducedMotion);
    const title = isDark
        ? props.lightModeLabel ?? "Switch to light theme"
        : props.darkModeLabel ?? "Switch to dark theme";

    return (
        <Tooltip title={title}>
            <Button
                aria-label={title}
                aria-pressed={isDark}
                aria-busy={busy}
                aria-disabled={busy}
                icon={isDark ? <SunOutlined aria-hidden="true" /> : <MoonOutlined aria-hidden="true" />}
                onClick={(event): void =>
                {
                    void toggleAsync(event.currentTarget);
                }}
                shape="circle"
                size={props.size}
            />
        </Tooltip>
    );
}
