import { SafetyCertificateOutlined } from "@ant-design/icons";
import { theme } from "antd";
import { lazy, Suspense } from "react";
import { AuthenticationBackground } from "./AuthenticationBackground.tsx";
import { AuthenticationIllustration } from "./AuthenticationIllustration.tsx";
import type { AuthenticationShellProps } from "./AuthenticationShellProps.ts";
import styles from "./AuthenticationShell.module.css";

const ThemeToggleButton = lazy(() => import("#platform/controls/ThemeToggleButton/ThemeToggleButton.tsx")
    .then(({ ThemeToggleButton }) => ({ default: ThemeToggleButton })));

/** Renders a responsive token-driven authentication frame with optional branding. */
export function AuthenticationShell(props: AuthenticationShellProps): React.JSX.Element
{
    const { token } = theme.useToken();
    const logoAlternativeText = props.logoAlternativeText ?? props.applicationName;
    const actions = props.actions === undefined
        ? <Suspense fallback={null}><ThemeToggleButton /></Suspense>
        : props.actions;

    return (
        <div className={styles.shell}
            style={{
                background: token.colorBgLayout,
                color: token.colorText,
                fontFamily: token.fontFamily,
                fontSize: token.fontSize,
                lineHeight: token.lineHeight,
            }}
        >
            <AuthenticationBackground />
            <header className={styles.brand}>
                {props.logoSource === undefined
                    ? <strong style={{ fontSize: token.fontSizeHeading3 }}>{props.applicationName}</strong>
                    : <img alt={logoAlternativeText} src={props.logoSource} className={styles.logo} />}
            </header>
            {actions === null ? null : <div className={styles.actions}>{actions}</div>}
            <aside aria-label={`${props.applicationName} overview`} className={styles.introduction}>
                <div className={styles.introductionContent}>
                    <div className={styles.hero}>
                        <div className={styles.heroContent}>
                            <strong style={{ color: token.colorPrimaryText }}>{"YOUR CONNECTED WORKSPACE"}</strong>
                            <h2 className={styles.heroTitle} style={{ fontWeight: token.fontWeightStrong }}>
                                {"Connected work."}<br /><span style={{ color: token.colorPrimaryText }}>{"Simpler every day."}</span>
                            </h2>
                            <p style={{ color: token.colorTextSecondary, fontSize: token.fontSizeLG, margin: 0 }}>
                                {"A single place to manage your work, collaborate with your team and keep everything moving."}
                            </p>
                            <strong>{"Your team. Your tools. One workspace."}</strong>
                            <span style={{ color: token.colorTextSecondary }}>{"Stay organized, work together and focus on what matters."}</span>
                        </div>
                        <AuthenticationIllustration />
                    </div>
                    <div style={{ borderTop: `${token.lineWidth}px solid ${token.colorPrimaryBorder}`, paddingTop: token.paddingLG }}>
                        <strong>{"BUILT FOR YOUR EVERYDAY WORK"}</strong>
                        <p style={{ color: token.colorTextSecondary, lineHeight: 1.9, marginBottom: 0, marginTop: token.marginSM }}>
                            {"Administration · Collaboration · Reporting"}
                        </p>
                    </div>
                </div>
            </aside>
            <div className={styles.panel} style={{ background: token.colorBgContainer }}>
                <main aria-labelledby={props.headingId} className={styles.main}>
                    <div className={styles.formContent}>
                        <header>
                            <div className={styles.formHeading}>
                                <h1 id={props.headingId} style={{ fontSize: token.fontSizeHeading2, fontWeight: token.fontWeightStrong, margin: 0, minWidth: 0 }}>{props.title}</h1>
                                <span aria-hidden="true" style={{ color: token.colorPrimary, flexShrink: 0, fontSize: token.fontSizeHeading2 }}><SafetyCertificateOutlined /></span>
                            </div>
                            {props.description === undefined ? null : <div style={{ color: token.colorTextSecondary, marginTop: token.marginSM }}>{props.description}</div>}
                        </header>
                        {props.children}
                    </div>
                </main>
                <footer aria-label="Application information" className={styles.footer} style={{ color: token.colorTextSecondary }}>{props.footer ?? props.applicationName}</footer>
            </div>
        </div>
    );
}
