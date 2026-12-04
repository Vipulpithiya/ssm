/** Wire contract for the Reporting package's version 1 A4 definition. Coordinates are in millimetres. */
export interface ReportDefinition
{
    readonly schemaVersion: 1;

    readonly title: string;

    readonly margins: ReportMarginsMm;

    readonly backgroundFileId?: string | null;

    readonly details: { readonly columns: readonly ReportDetailColumn[] };

    readonly reportHeader?: ReportTextBand | null;

    readonly pageHeader?: ReportTextBand | null;

    readonly reportFooter?: ReportTextBand | null;

    readonly pageFooter?: ReportTextBand | null;
}

/** Defines the four printable paper margins in millimetres. */
export interface ReportMarginsMm
{
    readonly top: number;

    readonly right: number;

    readonly bottom: number;

    readonly left: number;
}

/** Left, center, right in the same order as the .NET ReportTextAlignment enum. */
export type ReportTextAlignment = 0 | 1 | 2;

/** Top, middle, bottom in the same order as the .NET ReportTextVerticalAlignment enum. */
export type ReportTextVerticalAlignment = 0 | 1 | 2;

/** Default, Noto Sans, Noto Serif in the same order as the .NET ReportTextFontFamily enum. */
export type ReportTextFontFamily = 0 | 1 | 2;

/** Contains the supported numeric weights for report text. */
export const ReportTextFontWeights = [ 100, 200, 300, 400, 500, 600, 700, 800, 900 ] as const;
/** A supported weight for a chosen report font family. */
export type ReportTextFontWeight = typeof ReportTextFontWeights[number];

/** Identifies a page-level or report-level text band. */
export type ReportTextBandKey = "reportHeader" | "pageHeader" | "reportFooter" | "pageFooter";

/** The printable height and fields belonging to a text band. */
export interface ReportTextBand
{
    readonly heightMm: number;

    readonly elements: readonly ReportTextElement[];
}

/** A text field’s printable content, typography, and position. */
export interface ReportTextElement
{
    readonly xMm: number;

    readonly yMm: number;

    readonly widthMm: number;

    readonly heightMm: number;

    readonly text: string;

    readonly fontSizePoints: number;

    readonly alignment: ReportTextAlignment;

    readonly verticalAlignment?: ReportTextVerticalAlignment;

    readonly fontFamily?: ReportTextFontFamily;

    readonly fontWeight?: ReportTextFontWeight;

    readonly bold: boolean;
}

/** Defines one bound column of the report detail table. */
export interface ReportDetailColumn
{
    readonly fieldKey: string;

    readonly heading: string;

    readonly widthMm: number;

    readonly alignment: ReportTextAlignment;
}

/** Standard A4 paper width in millimetres. */
export const A4WidthMm = 210;
/** Standard A4 paper height in millimetres. */
export const A4HeightMm = 297;
