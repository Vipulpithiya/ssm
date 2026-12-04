import { BrowserNavigationTransitionType } from "@citl/platform-core";
import { theme } from "antd";
import { ViewTransition } from "react";
import { useReducedMotion } from "#platform/shared/Accessibility/UseReducedMotion.ts";
import type { PageTransitionProps } from "./PageTransitionProps.ts";
import styles from "./PageTransition.module.css";

/** Applies a short navigation-only page fade without animating ordinary content updates. */
export function PageTransition({ appear = false, children, navigationKey }: PageTransitionProps): React.JSX.Element
{
    const { token } = theme.useToken();
    const reducedMotion = useReducedMotion();
    const animation = token.motion && !reducedMotion ? styles.fade : "none";
    if (appear)
    {
        return <div className={animation === "none" ? undefined : styles.entrance} style={{ display: "contents" }}>{children}</div>;
    }

    return (
        <ViewTransition key={navigationKey} default="none" enter={{ default: "none", [BrowserNavigationTransitionType]: animation }} exit={{ default: "none", [BrowserNavigationTransitionType]: animation }}>
            {children}
        </ViewTransition>
    );
}
