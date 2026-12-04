import type { ReportDefinition, ReportMarginsMm, ReportTextBandKey, ReportTextElement } from "#platform/shared/Reporting/ReportDefinition.ts";

/** A4 canvas width in millimetres. */
export const PaperWidth = 210;
/** A4 canvas height in millimetres. */
export const PaperHeight = 297;
const TablePreviewHeight = 16;

/** The repeating page header or footer. */
export type ReportPageBand = "pageHeader" | "pageFooter";

/** The position and height of a rendered text band in millimetres. */
export interface BandFrame
{
    readonly key: ReportTextBandKey;

    readonly top: number;

    readonly height: number;
}

/** Calculates the text band positions and table start on the current report sheet. */
export function measure(definition: ReportDefinition): { readonly frames: BandFrame[]; readonly tableTop: number }
{
    const pageHeaderHeight = definition.pageHeader?.heightMm ?? 0;
    const reportHeaderHeight = definition.reportHeader?.heightMm ?? 0;
    const pageFooterHeight = definition.pageFooter?.heightMm ?? 0;
    const tableTop = definition.margins.top + pageHeaderHeight + reportHeaderHeight;
    const frames: BandFrame[] = [
        { key: "pageHeader", top: definition.margins.top, height: pageHeaderHeight },
        { key: "reportHeader", top: definition.margins.top + pageHeaderHeight, height: reportHeaderHeight },
        { key: "reportFooter", top: tableTop + TablePreviewHeight, height: definition.reportFooter?.heightMm ?? 0 },
        { key: "pageFooter", top: PaperHeight - definition.margins.bottom - pageFooterHeight, height: pageFooterHeight },
    ];

    return { frames, tableTop };
}

/** Rounds printable geometry to the report model’s millimetre precision. */
export function mm(value: number): number
{
    return Math.round(value * 1_000) / 1_000;
}

/** Totals the printable height reserved for the table and applicable bands. */
export function reservedHeight(frames: readonly BandFrame[], excluded?: ReportTextBandKey): number
{
    let height = TablePreviewHeight;
    for (const frame of frames)
    {
        if (frame.key !== excluded)
        {
            height += frame.height;
        }
    }

    return height;
}

/** Returns the distance to the lowest edge of the placed text fields. */
export function occupiedHeight(elements: readonly ReportTextElement[]): number
{
    let height = 0;
    for (const element of elements)
    {
        height = Math.max(height, element.yMm + element.heightMm);
    }

    return height;
}

/** Calculates the permitted height range for the requested page band. */
export function reportBandHeightRange(definition: ReportDefinition, key: ReportPageBand): { minimum: number; maximum: number }
{
    const minimum = occupiedHeight(definition[key]?.elements ?? []);
    const maximum = PaperHeight - definition.margins.top - definition.margins.bottom - reservedHeight(measure(definition).frames, key);

    return { minimum: mm(minimum), maximum: mm(maximum) };
}

/** Finds the largest margin that leaves room for existing page content. */
export function reportMarginMaximum(definition: ReportDefinition, side: keyof ReportMarginsMm): number
{
    const { margins } = definition;
    const remaining = side === "left" || side === "right" ? PaperWidth - margins.left - margins.right - 0.5
        : PaperHeight - margins.top - margins.bottom - reservedHeight(measure(definition).frames);

    return Math.max(margins[side], Math.floor((margins[side] + remaining) * 1_000) / 1_000);
}
