import { theme } from "antd";
import { useId } from "react";
import { useTheme } from "@/Presentation/Theme/ThemeContext";
import styles from "./AuthenticationShell.module.css";

/** Draws warm and cool corner glows, line art and subtle looping circles without intercepting the authentication controls. */
export function AuthenticationBackground(): React.JSX.Element
{
    const { token } = theme.useToken();
    const light = useTheme().theme === "light";
    const id = useId();
    const warm = light ? token.colorPrimaryBorder : token.colorPrimaryBg;
    const cool = token.colorInfoBg;

    return (
        <div aria-hidden="true" className={styles.background} data-motion={token.motion}>
            <svg className={styles.scenery} focusable="false" preserveAspectRatio="none" viewBox="0 0 1200 900">
                <defs>
                    <radialGradient id={`${id}-warm`}>
                        <stop offset="0" stopColor={warm} stopOpacity="0.9" />
                        <stop offset="1" stopColor={warm} stopOpacity="0" />
                    </radialGradient>
                    <radialGradient id={`${id}-cool`}>
                        <stop offset="0" stopColor={cool} stopOpacity="0.9" />
                        <stop offset="1" stopColor={cool} stopOpacity="0" />
                    </radialGradient>
                </defs>
                <ellipse cx="0" cy="0" rx="680" ry="480" fill={`url(#${id}-warm)`} />
                <ellipse cx="1200" cy="0" rx="560" ry="400" fill={`url(#${id}-warm)`} />
                <ellipse cx="0" cy="900" rx="580" ry="430" fill={`url(#${id}-cool)`} />
                <ellipse cx="1200" cy="900" rx="620" ry="440" fill={`url(#${id}-cool)`} />
                <g fill="none" stroke={token.colorPrimaryBorder} strokeWidth="1.5" opacity={light ? 0.65 : 0.4}>
                    <path d="M0 170C125 42 276 32 440 0M0 224C164 71 350 77 550 0" />
                    <path d="M1200 658C1050 770 978 830 806 900M1200 712C1080 813 1020 854 919 900" />
                </g>
                <g fill="none" stroke={token.colorInfoBorder} strokeWidth="1" opacity={light ? 0.65 : 0.45}>
                    <circle cx="1200" cy="0" r="188" />
                    <circle cx="1200" cy="0" r="240" />
                    <circle cx="0" cy="900" r="164" />
                    <circle cx="0" cy="900" r="213" />
                </g>
            </svg>
            <div className={`${styles.circle} ${styles.fromLeft}`} style={{ color: token.colorPrimaryBorder, opacity: light ? 0.5 : 0.35 }}><span className={styles.marker} /></div>
            <div className={`${styles.circle} ${styles.fromRight}`} style={{ color: token.colorInfoBorder, opacity: light ? 0.65 : 0.4 }}><span className={styles.marker} /></div>
        </div>
    );
}
