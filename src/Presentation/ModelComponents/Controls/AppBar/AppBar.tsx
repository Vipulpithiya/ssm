import { theme } from "antd";
import type { CSSProperties, ReactNode } from "react";
import type { AppBarProps } from "./AppBarProps.ts";

function appBarContent(leading: ReactNode, children: ReactNode, trailing: ReactNode): React.JSX.Element
{
    return (
        <>
            {leading}
            <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
            {trailing}
        </>
    );
}

/** Renders a theme-aware top or bottom application bar. */
export function AppBar({ ariaLabel, children, compact = false, leading, placement = "top", trailing }: AppBarProps): React.JSX.Element
{
    const { token } = theme.useToken();
    const style: CSSProperties = {
        alignItems: "center",
        background: token.colorBgContainer,
        boxSizing: "border-box",
        display: "flex",
        flex: placement === "top" ? "0 0 64px" : "0 0 48px",
        gap: token.marginSM,
        height: placement === "top" ? 64 : 48,
        justifyContent: "space-between",
        lineHeight: token.lineHeight,
        paddingBlock: 0,
        paddingInline: compact ? token.paddingSM : token.paddingLG,
        ...(placement === "top"
            ? { borderBottom: `${token.lineWidth}px ${token.lineType} ${token.colorBorderSecondary}` }
            : { borderTop: `${token.lineWidth}px ${token.lineType} ${token.colorBorderSecondary}` }),
    };
    const content = appBarContent(leading, children, trailing);

    return placement === "top" ? <header aria-label={ariaLabel} style={style}>{content}</header> : <footer aria-label={ariaLabel} style={style}>{content}</footer>;
}
