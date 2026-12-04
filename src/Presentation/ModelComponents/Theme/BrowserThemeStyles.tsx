import { ConfigProvider, theme } from "antd";
import { useContext } from "react";
import type { BrowserThemeStylesProps } from "./BrowserThemeStylesProps.ts";
import { getReadablePrimaryColor } from "./ThemeContrast.ts";

/** Aligns browser-native controls with their provider, including Ant Design portals. */
export function BrowserThemeStyles({ documentRoot, mode, scopeClass }: BrowserThemeStylesProps): React.JSX.Element
{
    const { token } = theme.useToken();
    const { csp, getPrefixCls } = useContext(ConfigProvider.ConfigContext);
    const scope = `[class~=${JSON.stringify(scopeClass)}]`;
    const surfaces = documentRoot ? `:root, ${scope}` : scope;
    const scrollbars = `${surfaces}, ${scope} *`;
    const autofill = [ `input${scope}:is(:autofill, :-webkit-autofill)`, `${scope} input:is(:autofill, :-webkit-autofill)` ];
    const disabledAutofill = autofill.map((selector) => `${selector}:disabled`).join(", ");
    const focusColor = mode === "dark" ? token.colorPrimaryTextHover : getReadablePrimaryColor(token.colorPrimary);
    const numberField = `[class~=${JSON.stringify(getPrefixCls("input-number-input"))}]`;
    const numberFrame = `[class~=${JSON.stringify(getPrefixCls("input-number"))}]`;
    const numberAffix = `[class~=${JSON.stringify(getPrefixCls("input-number-affix-wrapper"))}]`;
    const interactive = `:where(button, a, input, select, textarea, [tabindex]):not(:where(${numberField})):focus-visible`;
    const focusTargets = `${scope}${interactive}, ${scope} ${interactive}`;
    const numericFocus = `:is(${numberAffix}, ${numberFrame}:not(:where(${numberAffix} ${numberFrame}))):has(${numberField}:focus-visible)`;
    const linkElement = `a[href]:not([role="button"]):not([class~=${JSON.stringify(getPrefixCls("btn"))}])`;
    const links = `${linkElement}${scope}, ${scope} ${linkElement}`;
    const sidebar = `[class~=${JSON.stringify(getPrefixCls("layout-sider"))}]`;

    return (
        <style nonce={csp?.nonce}>
            {`
                ${documentRoot ? `html, body { background-color: ${token.colorBgLayout}; }` : ""}
                ${documentRoot ? `
                    :root[data-platform-theme-changing] *,
                    :root[data-platform-theme-changing] *::before,
                    :root[data-platform-theme-changing] *::after { transition: none !important; }
                    :root[data-platform-theme-changing]::view-transition-group(root),
                    :root[data-platform-theme-changing]::view-transition-old(root),
                    :root[data-platform-theme-changing]::view-transition-new(root) {
                        animation: none;
                        mix-blend-mode: normal;
                    }
                ` : ""}
                ${surfaces} {
                    color-scheme: ${mode};
                    --citl-browser-background: ${token.colorBgContainer};
                    --citl-browser-text: ${token.colorText};
                    --citl-browser-disabled-background: ${token.colorBgContainerDisabled};
                    --citl-browser-disabled-text: ${token.colorTextDisabled};
                    --citl-browser-scrollbar: ${token.colorTextTertiary};
                    --citl-surface-border: ${token.colorBorderSecondary};
                    --citl-surface-shadow: ${token.boxShadowTertiary};
                    --citl-elevated-background: ${token.colorBgElevated};
                    --citl-elevated-shadow: ${token.boxShadowSecondary};
                    --citl-browser-focus: ${focusColor};
                    --citl-browser-link: ${focusColor};
                }
                ${links} {
                    color: var(--citl-browser-link);
                    text-decoration-line: underline;
                    text-underline-offset: 2px;
                }
                ${focusTargets} {
                    outline: 2px solid var(--citl-browser-focus);
                    outline-offset: -2px;
                }
                ${scrollbars} {
                    scrollbar-color: var(--citl-browser-scrollbar) transparent;
                    scrollbar-width: thin;
                }
                ${autofill.join(", ")} {
                    box-shadow: 0 0 0 1000px var(--citl-browser-background) inset;
                    -webkit-text-fill-color: var(--citl-browser-text);
                    caret-color: var(--citl-browser-text);
                }
                ${disabledAutofill} {
                    box-shadow: 0 0 0 1000px var(--citl-browser-disabled-background) inset;
                    -webkit-text-fill-color: var(--citl-browser-disabled-text);
                }
                @media (prefers-reduced-motion: reduce) {
                    ${sidebar}${scope}, ${scope} ${sidebar} { transition: none !important; }
                }
                @media (forced-colors: active) {
                    ${surfaces} {
                        --citl-surface-border: CanvasText;
                        --citl-surface-shadow: none;
                        --citl-elevated-shadow: none;
                        --citl-browser-focus: Highlight;
                        --citl-browser-link: LinkText;
                    }
                    ${scope}${numericFocus}, ${scope} ${numericFocus} {
                        outline: 2px solid var(--citl-browser-focus);
                        outline-offset: -2px;
                    }
                    ${scrollbars} { scrollbar-color: auto; }
                    ${autofill.join(", ")} {
                        box-shadow: none;
                        -webkit-text-fill-color: FieldText;
                        caret-color: auto;
                    }
                    ${disabledAutofill} {
                        box-shadow: none;
                        -webkit-text-fill-color: GrayText;
                    }
                }
            `}
        </style>
    );
}
