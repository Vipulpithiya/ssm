import { DesktopOutlined, GlobalOutlined, MobileOutlined } from "@ant-design/icons";
import type { DeviceLogoProps } from "./DeviceLogoProps.ts";
import { Icon } from "#platform/controls/Icon/Icon.tsx";
import { Avatar } from "antd";
import { useState } from "react";
import styles from "./DeviceLogo.module.css";

const browserLogos: ReadonlyMap<string, string> = new Map([
    [ "chrome", new URL("./Assets/chrome.svg", import.meta.url).href ],
    [ "edge", new URL("./Assets/edge.svg", import.meta.url).href ],
    [ "firefox", new URL("./Assets/firefox.svg", import.meta.url).href ],
    [ "safari", new URL("./Assets/safari.svg", import.meta.url).href ],
    [ "opera", new URL("./Assets/opera.svg", import.meta.url).href ],
    [ "opera gx", new URL("./Assets/opera-gx.svg", import.meta.url).href ],
    [ "opera mini", new URL("./Assets/opera-mini.png", import.meta.url).href ],
    [ "brave", new URL("./Assets/brave.svg", import.meta.url).href ],
    [ "vivaldi", new URL("./Assets/vivaldi.svg", import.meta.url).href ],
    [ "samsung internet", new URL("./Assets/samsung-internet.svg", import.meta.url).href ],
    [ "chromium", new URL("./Assets/chromium.svg", import.meta.url).href ],
    [ "tor browser", new URL("./Assets/tor.png", import.meta.url).href ],
    [ "yandex", new URL("./Assets/yandex.png", import.meta.url).href ],
    [ "uc browser", new URL("./Assets/uc.svg", import.meta.url).href ],
    [ "duckduckgo", new URL("./Assets/duckduckgo.svg", import.meta.url).href ],
]);

const platformLogos: ReadonlyMap<string, string> = new Map([
    [ "windows", new URL("./Assets/windows.svg", import.meta.url).href ],
    [ "android", new URL("./Assets/android.svg", import.meta.url).href ],
    [ "macos", new URL("./Assets/apple.svg", import.meta.url).href ],
    [ "ios", new URL("./Assets/apple.svg", import.meta.url).href ],
    [ "linux", new URL("./Assets/linux.svg", import.meta.url).href ],
    [ "ubuntu", new URL("./Assets/ubuntu.svg", import.meta.url).href ],
]);

/** Displays a browser logo with the detected operating system badge and safe image fallbacks. */
export function DeviceLogo(props: DeviceLogoProps): React.JSX.Element
{
    const [ failedBrowserSource, setFailedBrowserSource ] = useState<string | null>(null);
    const [ failedPlatformSource, setFailedPlatformSource ] = useState<string | null>(null);
    const browser = props.browser.trim().toLowerCase();
    const platform = props.platform.trim().toLowerCase();
    const browserSource = browser === "safari" && platform === "ios" ? new URL("./Assets/safari-ios.svg", import.meta.url).href : browserLogos.get(browser);
    const platformSource = platformLogos.get(platform);
    const fallbackIcon = props.clientType === "DESKTOP" ? <DesktopOutlined /> : props.clientType === "MOBILE" ? <MobileOutlined /> : <GlobalOutlined />;

    return (
        <span className={styles["deviceLogo"]} aria-hidden="true">
            {browserSource !== undefined && browserSource !== failedBrowserSource ? (
                <img className={styles["browserLogo"]} src={browserSource} alt="" width={48} height={48} draggable={false} decoding="async" onError={(): void =>
                {
                    setFailedBrowserSource(browserSource);
                }} />
            ) : <Avatar size={48} icon={<Icon>{fallbackIcon}</Icon>} />}
            {platformSource !== undefined && platformSource !== failedPlatformSource ? (
                <span className={styles["platformBadge"]}>
                    <img src={platformSource} alt="" width={16} height={16} draggable={false} decoding="async" onError={(): void =>
                    {
                        setFailedPlatformSource(platformSource);
                    }} />
                </span>
            ) : null}
        </span>
    );
}
