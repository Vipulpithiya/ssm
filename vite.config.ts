import { createCache, extractStyle, StyleProvider } from "@ant-design/cssinjs";
import react from "@vitejs/plugin-react";
import { Spin } from "antd";
import { fileURLToPath, URL } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { defineConfig, type Plugin } from "vite";

function startupSpinner(): Plugin
{
    const cache = createCache();
    const markup = renderToStaticMarkup(createElement(StyleProvider, { cache }, createElement(Spin, {
        description: "Loading…",
        fullscreen: true,
        // The startup styles are removed before runtime spinners mount.
        prefixCls: "app-bootstrap-spin",
        size: "large",
        styles: {
            root: { backgroundColor: "var(--app-workspace, #f5f5f5)", zIndex: 1601 },
            section: { color: "var(--app-primary, #ab2638)" },
            description: { color: "var(--app-text, #1f1f1f)" },
        },
    })));
    const styles = extractStyle(cache, { plain: true });

    return {
        name: "startup-spinner",
        transformIndexHtml: () => [
            { tag: "style", attrs: { id: "app-bootstrap-style" }, children: styles, injectTo: "head" },
            { tag: "div", attrs: { id: "app-bootstrap", role: "status" }, children: markup, injectTo: "body-prepend" },
        ],
    };
}

function splitAntDesignDependencies(): Plugin
{
    return {
        name: "split-antd-dependencies",
        apply: "build",
        enforce: "pre",
        transform(code, id)
        {
            const module = id.replaceAll("\\", "/");
            if (module.endsWith("/node_modules/antd/es/form/context.js"))
            {
                // The form context is shared with Input. Loading it should not pull in validation.
                return code.replace("from '@rc-component/form';", "from '@rc-component/form/es/FormContext.js';");
            }
            if (module.endsWith("/node_modules/antd/es/config-provider/index.js"))
            {
                // The shared tooltip is only instantiated when tooltip.unique is enabled.
                return code.replace("import UniqueProvider from '../tooltip/UniqueProvider';", `
                    const SharedTooltip = React.lazy(() => import('../tooltip/UniqueProvider'));
                    const UniqueProvider = ({ children }) => React.createElement(React.Suspense, { fallback: null },
                        React.createElement(SharedTooltip, null, children));
                `);
            }
            return null;
        },
    };
}

export default defineConfig(({ mode }) => ({
    // Vercel serves the build from the domain root; IIS hosts it under /UTCLSDM/.
    base: mode === "production" && !process.env.VERCEL ? "/UTCLSDM/" : "/",
    build: {
        manifest: true,
    },
    plugins: [ startupSpinner(), splitAntDesignDependencies(), react() ],
    resolve: {
        alias: {
            "@": fileURLToPath(new URL("./src", import.meta.url)),
        },
    },
    server: {
        proxy: {
            "/UTCLSDMAPI": {
                changeOrigin: true,
                secure: true,
                target: "https://www.citl.co.in",
            },
        },
    },
    preview: {
        proxy: {
            "/UTCLSDMAPI": {
                changeOrigin: true,
                secure: true,
                target: "https://www.citl.co.in",
            },
        },
    },
}));
