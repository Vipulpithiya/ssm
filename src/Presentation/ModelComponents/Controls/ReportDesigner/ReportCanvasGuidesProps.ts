import type { RefObject } from "react";
import type { ReportDefinition, ReportMarginsMm } from "#platform/shared/Reporting/ReportDefinition.ts";
import type { ReportPageBand } from "./ReportPrintSpace.ts";

/** Identifies a report band or one of its four paper margins. */
export type ReportCanvasGuide = ReportPageBand | keyof ReportMarginsMm;

/** Positions and moves the report's margins and bands within the canvas. */
export interface ReportCanvasGuidesProps
{
    readonly host: RefObject<HTMLDivElement | null>;

    readonly definition: ReportDefinition;

    readonly disabled: boolean;

    readonly onResize: (guide: ReportCanvasGuide, distanceMm: number) => void;
}
