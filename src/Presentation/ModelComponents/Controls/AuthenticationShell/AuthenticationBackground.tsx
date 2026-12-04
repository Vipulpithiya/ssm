import { theme } from "antd";
import styles from "./AuthenticationShell.module.css";

/** Adds subtle looping circles without intercepting the authentication controls. */
export function AuthenticationBackground(): React.JSX.Element
{
    const { token } = theme.useToken();

    return (
        <div aria-hidden="true" className={styles.background} data-motion={token.motion} style={{ background: `radial-gradient(ellipse at top left, ${token.colorPrimaryBgHover}, transparent 65%), radial-gradient(ellipse at bottom right, ${token.colorPrimaryBg}, transparent 60%)` }}>
            <div className={`${styles.circle} ${styles.fromLeft}`} style={{ color: token.colorPrimaryBorder }}><span className={styles.marker} /></div>
            <div className={`${styles.circle} ${styles.fromRight}`} style={{ color: token.colorPrimaryBorder }}><span className={styles.marker} /></div>
        </div>
    );
}
