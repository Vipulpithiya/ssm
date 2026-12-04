import type { ReportDefinition } from "#platform/shared/Reporting/ReportDefinition.ts";
import type { ReportDesignerCanvasProps } from "./ReportDesignerCanvasProps.ts";
import type { ReportArtworkPlacement } from "./ReportDesignerContracts.ts";
import type { ReportPageBand } from "./ReportPrintSpace.ts";
import type { ReportTemplateState } from "./UseReportTemplate.ts";

/** Combines the editable canvas and optional stationery setup panel. */
export interface ReportDesignerEditorProps extends Omit<ReportDesignerCanvasProps, "definition" | "background">
{
    readonly state: ReportTemplateState;

    readonly editedLayout: ReportDefinition | null;

    readonly artworkPlacement: ReportArtworkPlacement;

    readonly busy: boolean;

    readonly canEdit: boolean;

    readonly canUploadArtwork: boolean;

    readonly canPreview: boolean;

    readonly canPreviewPreprinted: boolean;

    readonly printing: boolean;

    readonly onArtworkPlacement: (placement: ReportArtworkPlacement) => void;

    readonly onUpload: () => void;

    readonly onRemoveArtwork: () => void;

    readonly onPreviewPreprinted: () => void;

    readonly onInsert: (key: string) => void;

    readonly onResize: (band: ReportPageBand, heightMm: number) => void;
}
