import { readFile, readdir } from "node:fs/promises";
import { gzipSync } from "node:zlib";

const DistDirectory = new URL("../dist/", import.meta.url);
const html = await readFile(new URL("index.html", DistDirectory), "utf8");
const manifest = JSON.parse(await readFile(new URL(".vite/manifest.json", DistDirectory), "utf8"));

function assetPaths(pattern)
{
    return [ ...html.matchAll(pattern) ].map((match) => match[1]).filter(Boolean);
}

const entryScripts = assetPaths(/<script[^>]+src="([^"]+\.js)"/giu);
const preloads = assetPaths(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+\.js)"/giu);
const stylesheets = assetPaths(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+\.css)"/giu);
const inlineStyles = [ ...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/giu) ].map((match) => match[1]);

if (entryScripts.length !== 1 || stylesheets.length === 0)
{
    throw new Error("Could not resolve the production entry assets from dist/index.html.");
}

const manifestEntryFile = manifest["index.html"]?.file;
if (typeof manifestEntryFile !== "string" || !entryScripts[0].endsWith(manifestEntryFile))
{
    throw new Error("Could not resolve the Vite public base path from the production manifest.");
}
const publicBasePath = entryScripts[0].slice(0, -manifestEntryFile.length);

async function readAsset(assetPath)
{
    const withoutBase = publicBasePath && assetPath.startsWith(publicBasePath)
        ? assetPath.slice(publicBasePath.length)
        : assetPath;
    const relative = withoutBase.replace(/^\//u, "");
    return readFile(new URL(relative, DistDirectory));
}

const entry = await readAsset(entryScripts[0]);
const initialJavascript = [ entry, ...await Promise.all(preloads.map(readAsset)) ];
const initialStyles = await Promise.all(stylesheets.map(readAsset));
const entryGzip = gzipSync(entry).byteLength;
const javascriptGzip = initialJavascript.reduce((sum, asset) => sum + gzipSync(asset).byteLength, 0);
const cssGzip = [ ...initialStyles, ...inlineStyles ].reduce((sum, asset) => sum + gzipSync(asset).byteLength, 0);
const totalInitialGzip = javascriptGzip + cssGzip;

function collectManifestGraph(entryKey, javascript = new Set(), css = new Set(), visited = new Set())
{
    if (visited.has(entryKey))
    {
        return { css, javascript };
    }
    visited.add(entryKey);

    const chunk = manifest[entryKey];
    if (chunk === undefined)
    {
        throw new Error(`Manifest entry '${entryKey}' is missing.`);
    }
    if (typeof chunk.file === "string" && chunk.file.endsWith(".js"))
    {
        javascript.add(chunk.file);
    }
    for (const stylesheet of chunk.css ?? [])
    {
        css.add(stylesheet);
    }
    for (const dependency of chunk.imports ?? [])
    {
        collectManifestGraph(dependency, javascript, css, visited);
    }

    return { css, javascript };
}

const loginGraph = collectManifestGraph("src/Presentation/Pages/Login/LoginPage.tsx");
collectManifestGraph("index.html", loginGraph.javascript, loginGraph.css);
const loginJavascript = await Promise.all([ ...loginGraph.javascript ].map((asset) => readAsset(`/${asset}`)));
const loginStyles = await Promise.all([ ...loginGraph.css ].map((asset) => readAsset(`/${asset}`)));
const loginJavascriptGzip = loginJavascript.reduce((sum, asset) => sum + gzipSync(asset).byteLength, 0);
const loginCssGzip = [ ...loginStyles, ...inlineStyles ].reduce((sum, asset) => sum + gzipSync(asset).byteLength, 0);
const loginRouteGzip = loginJavascriptGzip + loginCssGzip;

const Limits = {
    cssGzip: 25 * 1024,
    entryGzip: 125 * 1024,
    loginRouteGzip: 160 * 1024,
    totalInitialGzip: 160 * 1024,
};

const failures = [];
if (entryGzip > Limits.entryGzip)
{
    failures.push(`Entry JS gzip ${entryGzip} exceeds ${Limits.entryGzip}.`);
}
if (cssGzip > Limits.cssGzip)
{
    failures.push(`Initial CSS gzip ${cssGzip} exceeds ${Limits.cssGzip}.`);
}
if (totalInitialGzip > Limits.totalInitialGzip)
{
    failures.push(`Initial JS+CSS gzip ${totalInitialGzip} exceeds ${Limits.totalInitialGzip}.`);
}
if (loginRouteGzip > Limits.loginRouteGzip)
{
    failures.push(`Login route JS+CSS gzip ${loginRouteGzip} exceeds ${Limits.loginRouteGzip}.`);
}

const assetDirectory = new URL("assets/", DistDirectory);
const assetNames = await readdir(assetDirectory);
const cssContents = await Promise.all(assetNames
    .filter((name) => name.endsWith(".css"))
    .map(async (name) => readFile(new URL(name, assetDirectory), "utf8")));
if (cssContents.some((content) => /fonts\.(?:googleapis|gstatic)\.com/iu.test(content)))
{
    failures.push("Built CSS still contains a Google Fonts request.");
}

console.log(`Performance budget: entry=${(entryGzip / 1024).toFixed(1)} KiB gzip, initial JS=${(javascriptGzip / 1024).toFixed(1)} KiB gzip, initial CSS=${(cssGzip / 1024).toFixed(1)} KiB gzip, initial total=${(totalInitialGzip / 1024).toFixed(1)} KiB gzip, Login route=${(loginRouteGzip / 1024).toFixed(1)} KiB gzip.`);

if (failures.length > 0)
{
    for (const failure of failures)
    {
        console.error(`PERF BUDGET: ${failure}`);
    }
    process.exitCode = 1;
}
