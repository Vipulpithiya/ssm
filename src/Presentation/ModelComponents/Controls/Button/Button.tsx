import { Button as AntButton } from "antd";
import { ArrowLeftOutlined, PlusOutlined, SaveOutlined, UndoOutlined } from "@ant-design/icons";
import type { ReactNode } from "react";
import type { ButtonProps } from "./ButtonProps.ts";
import { ShortcutDefinitions, type ShortcutCommand } from "#platform/shared/Shortcuts/ShortcutDefinitions.ts";
import { Tooltip } from "#platform/controls/Tooltip/Tooltip.tsx";

const CommandIcons: Partial<Record<ShortcutCommand, ReactNode>> = { create: <PlusOutlined />, save: <SaveOutlined />, reset: <UndoOutlined />, back: <ArrowLeftOutlined /> };

/** Renders the stable CITL button contract through Ant Design. */
export function Button({ ariaLabel, children, command, disabled = false, form, htmlType = "button", icon, isBlock = false, isDanger = false, isLoading = false, onClick, size = "medium", title, variant = "default", ...nativeProps }: ButtonProps): React.JSX.Element
{
    const action = command ?? (htmlType === "submit" ? "save" : undefined);
    const shortcut = ShortcutDefinitions.find((item): boolean => item.id === action);
    const commandIcon = action === undefined ? undefined : CommandIcons[action];
    const hint = title ?? (shortcut === undefined ? undefined : `${shortcut.label} (${shortcut.keys.join("+")})`);
    const button = (
        <AntButton
            {...nativeProps}
            data-platform-command={action}
            data-platform-command-disabled={disabled || isLoading}
            aria-keyshortcuts={shortcut?.keys.join("+").replace("Ctrl", "Control").replace("Esc", "Escape")}
            aria-label={ariaLabel ?? nativeProps["aria-label"]}
            block={isBlock}
            danger={isDanger}
            disabled={disabled}
            form={form}
            htmlType={htmlType}
            icon={icon === undefined ? commandIcon : icon}
            loading={isLoading}
            size={size === "medium" ? "middle" : size}
            type={variant}
            onClick={onClick}
        >
            {children}
        </AntButton>
    );

    return hint === undefined || hint.length === 0 ? button : <Tooltip title={hint}>{button}</Tooltip>;
}
