import type { Ref } from "react";
import type { ReportDefinition, ReportMarginsMm } from "#platform/shared/Reporting/ReportDefinition.ts";
import type { ReportDesignerField } from "./PdfmeReportLayout.ts";
import type { ReportPageBand } from "./ReportPrintSpace.ts";

/** Reads and changes the report currently open in pdfme. */
export interface ReportDesignerCanvasHandle
{
    readonly readLayout: () => ReportDefinition;

    readonly addField: (field: ReportDesignerField) => void;

    readonly applyMargins: (margins: ReportMarginsMm) => void;

    readonly resizeBand: (band: ReportPageBand, heightMm: number) => void;

    readonly snapSelectedField: () => boolean;
}

/** Connects the canvas editor, current layout, and host callbacks. */
export interface ReportDesignerCanvasProps
{
    readonly definition: ReportDefinition;

    readonly showGrid: boolean;

    readonly background: ArrayBuffer | null;

    readonly fields: readonly ReportDesignerField[];

    readonly stationerySetup: boolean;

    readonly editable: boolean;

    readonly onChange: () => void;

    readonly onLayoutChange: (definition: ReportDefinition) => void;

    readonly onSave: (definition: ReportDefinition) => void;

    readonly onError: (message: string) => void;

    readonly onReady: (ready: boolean) => void;

    readonly onSelectionChange: (canSnap: boolean) => void;

    readonly ref: Ref<ReportDesignerCanvasHandle>;
}
