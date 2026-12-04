import { theme } from "antd";
import styles from "./AuthenticationShell.module.css";

/** Illustrates a connected workspace without customer-specific artwork or text. */
export function AuthenticationIllustration(): React.JSX.Element
{
    const { token } = theme.useToken();

    return (
        <svg aria-hidden="true" focusable="false" viewBox="0 0 480 420" className={styles.illustration} data-motion={token.motion}>
            <ellipse cx="240" cy="374" rx="142" ry="14" fill={token.colorPrimaryBg} />
            <circle cx="240" cy="208" r="142" fill={token.colorPrimaryBg} stroke={token.colorPrimaryBorder} strokeWidth="1.5" />
            <g className={styles.globe} fill="none" stroke={token.colorPrimaryBorder} strokeWidth="1.4">
                <ellipse cx="240" cy="208" rx="56" ry="142" />
                <ellipse cx="240" cy="208" rx="108" ry="142" />
                <ellipse cx="240" cy="208" rx="142" ry="38" />
                <ellipse cx="240" cy="139" rx="118" ry="28" />
                <ellipse cx="240" cy="277" rx="118" ry="28" />
                <path d="M240 66V350M98 208H382" />
            </g>
            <circle cx="240" cy="208" r="184" fill="none" stroke={token.colorPrimaryBorder} strokeWidth="1.8" strokeDasharray="4 8" />
            <g fill="none" stroke={token.colorPrimaryBorder} strokeWidth="2" strokeDasharray="3 6">
                <path d="M202 251Q172 179 151 157M202 251Q244 172 286 132M202 251Q273 218 333 254" />
            </g>
            <circle cx="151" cy="157" r="5" fill={token.colorPrimary} />
            <circle cx="286" cy="132" r="5" fill={token.colorPrimary} />
            <circle cx="333" cy="254" r="5" fill={token.colorPrimary} />
            <circle cx="202" cy="251" r="12" fill={token.colorBgContainer} stroke={token.colorPrimary} strokeWidth="3" />
            <circle cx="202" cy="251" r="4" fill={token.colorPrimary} />
            <rect x="231" y="182" width="64" height="52" rx="8" fill={token.colorBgContainer} stroke={token.colorPrimary} strokeWidth="2.5" />
            <path d="M231 198H295M247 198V234M255 210H283M255 222H275" fill="none" stroke={token.colorPrimary} strokeWidth="2" />
            <g className={styles.orbit} fill={token.colorPrimary} stroke={token.colorBgContainer} strokeWidth="3">
                <circle cx="240" cy="24" r="7" />
                <circle cx="399" cy="300" r="7" />
                <circle cx="81" cy="300" r="7" />
            </g>
        </svg>
    );
}
