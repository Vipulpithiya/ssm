import { Button as AntButton } from "antd";
import type { ReactNode } from "react";

export type ButtonVariant = "filled" | "outlined" | "text";
export type ButtonColor = "primary" | "secondary" | "error";

export interface ButtonProps
{
    readonly ariaLabel?: string;
    readonly ariaPressed?: boolean;
    readonly children?: ReactNode;
    readonly className?: string;
    readonly color?: ButtonColor;
    readonly disabled?: boolean;
    readonly fullWidth?: boolean;
    readonly icon?: ReactNode;
    readonly isLoading?: boolean;
    readonly size?: "small" | "medium" | "large";
    readonly tabIndex?: number;
    readonly title?: string;
    readonly type?: "button" | "submit" | "reset";
    readonly variant?: ButtonVariant;
    readonly onClick?: React.MouseEventHandler<HTMLButtonElement>;
}

const buttonColors = { primary: "primary", secondary: "default", error: "danger" } as const;
const buttonVariants = { filled: "solid", outlined: "outlined", text: "text" } as const;

export function Button({
    ariaLabel, ariaPressed, children, className, color = "primary", disabled, fullWidth = false,
    icon, isLoading = false, size = "medium", tabIndex, title, type = "button", variant = "filled", onClick,
}: ButtonProps): React.JSX.Element
{
    return (
        <AntButton
            aria-busy={isLoading || undefined}
            aria-label={ariaLabel}
            aria-pressed={ariaPressed}
            block={fullWidth}
            className={["button", className].filter(Boolean).join(" ")}
            color={buttonColors[color]}
            disabled={disabled === true || isLoading}
            htmlType={type}
            icon={icon}
            loading={isLoading}
            size={size === "medium" ? "middle" : size}
            tabIndex={tabIndex}
            title={title}
            variant={buttonVariants[variant]}
            onClick={onClick}
        >
            {children}
        </AntButton>
    );
}
