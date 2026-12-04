import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import type { ShortcutCommand } from "#platform/shared/Shortcuts/ShortcutDefinitions.ts";

/** Supported cross-platform button emphasis variants. */
export type ButtonVariant = "default" | "primary" | "text" | "link";

/** Supported cross-platform button sizes. */
export type ButtonSize = "small" | "medium" | "large";

/** Configures the shared platform button contract. */
export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className" | "color" | "disabled" | "form" | "onClick" | "size" | "type">
{
    /** Registers this existing action with the shared keyboard shortcut manager. */
    readonly command?: ShortcutCommand;

    /** Native class names, including those supplied by overlay triggers. */
    readonly className?: string;

    /** Native button reference used for focus and overlay positioning. */
    readonly ref?: Ref<HTMLButtonElement>;

    /** Button content. */
    readonly children?: ReactNode;

    /** Optional leading or standalone icon. */
    readonly icon?: ReactNode;

    /** Accessible name for icon-only buttons. */
    readonly ariaLabel?: string;

    /** Associates a submit/reset button with a form element. */
    readonly form?: string;

    /** Native form button behavior. */
    readonly htmlType?: "button" | "submit" | "reset";

    /** Cross-platform visual size. */
    readonly size?: ButtonSize;

    /** Cross-platform visual emphasis. */
    readonly variant?: ButtonVariant;

    /** Controls the standard Ant Design button outline shape. */
    readonly shape?: "default" | "circle" | "round";

    /** Applies destructive-action emphasis. */
    readonly isDanger?: boolean;

    /** Shows progress and blocks activation. */
    readonly isLoading?: boolean;

    /** Expands the button to its container width. */
    readonly isBlock?: boolean;

    /** Disables activation. */
    readonly disabled?: boolean;

    /** Handles user activation. */
    readonly onClick?: () => void;
}
