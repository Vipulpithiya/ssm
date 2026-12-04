import { theme } from "antd";
import type { CSSProperties } from "react";
import type { ApplicationShellContentPadding, ApplicationShellProps } from "./ApplicationShellProps.ts";
import { useApplicationShellEntrance } from "./UseApplicationShellEntrance.ts";
import styles from "./ApplicationShell.module.css";

function resolvePadding(padding: ApplicationShellContentPadding, compact: number, normal: number): number
{
    if (padding === "none")
    {
        return 0;
    }

    return padding === "compact" ? compact : normal;
}

/** Renders a generic full-height application frame around navigation, chrome and content. */
export function ApplicationShell({ children, contentAriaLabel, contentPadding = "default", entrance = true, footer, header, navigation, onEntranceComplete }: ApplicationShellProps): React.JSX.Element
{
    const { token } = theme.useToken();
    const animateEntrance = entrance && token.motion && (header !== undefined || footer !== undefined || navigation !== undefined);
    const { root, ready, settled } = useApplicationShellEntrance(animateEntrance, onEntranceComplete);
    const entranceClass = ready ? settled ? undefined : styles.entrance : styles.waiting;
    const contentStyle: CSSProperties = {
        background: token.colorBgLayout,
        flex: 1,
        minHeight: 0,
        overflow: "auto",
        padding: resolvePadding(contentPadding, token.paddingSM, token.paddingLG),
    };

    return (
        <div ref={root} className={animateEntrance ? entranceClass : undefined} style={{ background: token.colorBgLayout, display: "flex", height: "var(--platform-viewport-height, 100dvh)", overflow: "hidden" }}>
            {navigation}
            <div className={styles.column} style={{ display: "flex", flex: 1, flexDirection: "column", height: "var(--platform-viewport-height, 100dvh)", minWidth: 0, overflow: "hidden" }}>
                {header}
                <main aria-label={contentAriaLabel} style={contentStyle}>
                    {children}
                </main>
                {footer}
            </div>
        </div>
    );
}
