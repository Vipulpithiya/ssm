import type { ReportDefinition } from "#platform/shared/Reporting/ReportDefinition.ts";
import type { ReportDesignerField } from "./PdfmeReportLayout.ts";
import type { ReportPageBand } from "./ReportPrintSpace.ts";
import type { ReportArtworkPlacement } from "./ReportDesignerContracts.ts";

/** Supplies stationery choices and workflow callbacks to the report editor. */
export interface ReportStationeryPanelProps
{
    readonly layout: ReportDefinition;

    readonly fields: readonly ReportDesignerField[];

    readonly editable: boolean;

    readonly artworkPlacement: ReportArtworkPlacement;

    readonly onArtworkPlacement: (placement: ReportArtworkPlacement) => void;

    readonly onUpload: (() => void) | undefined;

    readonly onRemoveArtwork: () => void;

    readonly onPreviewPreprinted: (() => void) | undefined;

    readonly previewing: boolean;

    readonly onInsert: (fieldKey: string) => void;

    readonly onResize: (key: ReportPageBand, heightMm: number) => void;
}
