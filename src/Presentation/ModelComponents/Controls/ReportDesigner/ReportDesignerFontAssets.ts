import type { Font } from "@pdfme/common";
import { readPublicBrowserAssetAsync } from "@citl/platform-core";
import type { ReportTextFontFamily, ReportTextFontWeight } from "#platform/shared/Reporting/ReportDefinition.ts";
import outfit100 from "@fontsource/outfit/files/outfit-latin-100-normal.woff2?url";
import outfit200 from "@fontsource/outfit/files/outfit-latin-200-normal.woff2?url";
import outfit300 from "@fontsource/outfit/files/outfit-latin-300-normal.woff2?url";
import outfit400 from "@fontsource/outfit/files/outfit-latin-400-normal.woff2?url";
import outfit500 from "@fontsource/outfit/files/outfit-latin-500-normal.woff2?url";
import outfit600 from "@fontsource/outfit/files/outfit-latin-600-normal.woff2?url";
import outfit700 from "@fontsource/outfit/files/outfit-latin-700-normal.woff2?url";
import outfit800 from "@fontsource/outfit/files/outfit-latin-800-normal.woff2?url";
import outfit900 from "@fontsource/outfit/files/outfit-latin-900-normal.woff2?url";
import notoSans100 from "@fontsource/noto-sans/files/noto-sans-latin-100-normal.woff2?url";
import notoSans200 from "@fontsource/noto-sans/files/noto-sans-latin-200-normal.woff2?url";
import notoSans300 from "@fontsource/noto-sans/files/noto-sans-latin-300-normal.woff2?url";
import notoSans400 from "@fontsource/noto-sans/files/noto-sans-latin-400-normal.woff2?url";
import notoSans500 from "@fontsource/noto-sans/files/noto-sans-latin-500-normal.woff2?url";
import notoSans600 from "@fontsource/noto-sans/files/noto-sans-latin-600-normal.woff2?url";
import notoSans700 from "@fontsource/noto-sans/files/noto-sans-latin-700-normal.woff2?url";
import notoSans800 from "@fontsource/noto-sans/files/noto-sans-latin-800-normal.woff2?url";
import notoSans900 from "@fontsource/noto-sans/files/noto-sans-latin-900-normal.woff2?url";
import notoSerif100 from "@fontsource/noto-serif/files/noto-serif-latin-100-normal.woff2?url";
import notoSerif200 from "@fontsource/noto-serif/files/noto-serif-latin-200-normal.woff2?url";
import notoSerif300 from "@fontsource/noto-serif/files/noto-serif-latin-300-normal.woff2?url";
import notoSerif400 from "@fontsource/noto-serif/files/noto-serif-latin-400-normal.woff2?url";
import notoSerif500 from "@fontsource/noto-serif/files/noto-serif-latin-500-normal.woff2?url";
import notoSerif600 from "@fontsource/noto-serif/files/noto-serif-latin-600-normal.woff2?url";
import notoSerif700 from "@fontsource/noto-serif/files/noto-serif-latin-700-normal.woff2?url";
import notoSerif800 from "@fontsource/noto-serif/files/noto-serif-latin-800-normal.woff2?url";
import notoSerif900 from "@fontsource/noto-serif/files/noto-serif-latin-900-normal.woff2?url";

const FamilyNames = [ "Default", "Noto Sans", "Noto Serif" ] as const;

/** Font families available to the report designer’s field picker. */
export const ReportFontFamilyOptions = [
    { label: FamilyNames[0], value: 0 },
    { label: FamilyNames[1], value: 1 },
    { label: FamilyNames[2], value: 2 },
] as const;

const FaceUrls = {
    0: { 100: outfit100, 200: outfit200, 300: outfit300, 400: outfit400, 500: outfit500, 600: outfit600, 700: outfit700, 800: outfit800, 900: outfit900 },
    1: { 100: notoSans100, 200: notoSans200, 300: notoSans300, 400: notoSans400, 500: notoSans500, 600: notoSans600, 700: notoSans700, 800: notoSans800, 900: notoSans900 },
    2: { 100: notoSerif100, 200: notoSerif200, 300: notoSerif300, 400: notoSerif400, 500: notoSerif500, 600: notoSerif600, 700: notoSerif700, 800: notoSerif800, 900: notoSerif900 },
} satisfies Record<ReportTextFontFamily, Record<ReportTextFontWeight, string>>;

/** Returns the editor’s stable lookup name for a selected font face. */
export function reportFontName(family: ReportTextFontFamily, weight: ReportTextFontWeight): string
{
    return `${FamilyNames[family]} ${weight}`;
}

const loadedFaces = new Map<string, Promise<Font[string]>>();

async function fetchFaceAsync(family: ReportTextFontFamily, weight: ReportTextFontWeight): Promise<Font[string]>
{
    const data = await readPublicBrowserAssetAsync(FaceUrls[family][weight]);

    return { data, fallback: family === 0 && weight === 400 };
}

/** Fetches a selected face once, sharing the request across fields and reopened layouts. */
export function loadReportFontAsync(family: ReportTextFontFamily, weight: ReportTextFontWeight): Promise<Font[string]>
{
    const name = reportFontName(family, weight);
    let face = loadedFaces.get(name);
    if (face === undefined)
    {
        face = fetchFaceAsync(family, weight).catch((failure: unknown): never =>
        {
            loadedFaces.delete(name);
            throw failure;
        });
        loadedFaces.set(name, face);
    }

    return face;
}
