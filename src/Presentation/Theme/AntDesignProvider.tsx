import { ConfigProvider, theme as antTheme } from "antd";
import type { ReactNode } from "react";
import { useTheme } from "./ThemeContext";

// Ant Design derives the hover, active and tinted shades from this seed in both themes.
const brandOrange = "#ff6b2a";
// Links use darker/lighter shades of the seed so text stays readable on each surface.
const lightAccentText = "#b94d1d";
const darkAccentText = "#e87f4c";
const fontFamily = '"Outfit Variable", sans-serif';
const typography = { fontFamily, fontFamilyCode: fontFamily };

const appearance = {
    light: {
        algorithm: antTheme.defaultAlgorithm,
        token: {
            ...typography,
            colorPrimary: brandOrange,
            colorLink: lightAccentText,
            colorLinkHover: lightAccentText,
        },
    },
    dark: {
        algorithm: antTheme.darkAlgorithm,
        token: {
            ...typography,
            // Ant Design maps this seed to the shared #dc5e27 Dark accent.
            colorPrimary: brandOrange,
            colorLink: darkAccentText,
            colorLinkHover: darkAccentText,
        },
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
