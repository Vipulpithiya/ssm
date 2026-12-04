import { ConfigProvider, theme as antTheme } from "antd";
import type { ReactNode } from "react";
import { useTheme } from "./ThemeContext";

const brandCrimson = "#ab2638";
const darkAccentText = "#efa8b4";
const fontFamily = '"Outfit Variable", sans-serif';
const typography = { fontFamily, fontFamilyCode: fontFamily };

const appearance = {
    light: {
        algorithm: antTheme.defaultAlgorithm,
        token: {
            ...typography,
            colorPrimary: brandCrimson,
            colorPrimaryHover: "#b63347",
            colorPrimaryActive: "#8b1629",
            colorPrimaryBg: "#fff1f3",
            colorPrimaryBgHover: "#ffe5e9",
            colorPrimaryBorder: "#bc6c79",
            colorLink: brandCrimson,
            colorLinkHover: "#8b1629",
        },
    },
    dark: {
        algorithm: antTheme.darkAlgorithm,
        token: {
            ...typography,
            // Ant Design maps this seed to the shared #d06d7e Dark accent.
            colorPrimary: "#f17d91",
            colorPrimaryHover: "#d77686",
            colorPrimaryActive: "#c76576",
            colorPrimaryBg: "#321a22",
            colorPrimaryBgHover: "#41232d",
            colorPrimaryBorder: "#9f5e6a",
            colorPrimaryText: darkAccentText,
            colorLink: darkAccentText,
            colorLinkHover: "#f9c1cb",
        },
        components: { Button: { primaryColor: "#211115" } },
    },
};

const loginAppearance = {
    light: { ...appearance.light, token: { ...appearance.light.token, fontWeightStrong: 700 } },
    dark: { ...appearance.dark, token: { ...appearance.dark.token, fontWeightStrong: 700 } },
};

export function AntDesignProvider({ children, login = false }: { readonly children: ReactNode; readonly login?: boolean }): React.JSX.Element
{
    const { theme } = useTheme();
    return <ConfigProvider theme={login ? loginAppearance[theme] : appearance[theme]}>{children}</ConfigProvider>;
}
