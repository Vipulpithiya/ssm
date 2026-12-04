import type { ReportDefinition } from "#platform/shared/Reporting/ReportDefinition.ts";
import type { ReportDesignerField } from "./PdfmeReportLayout.ts";
import type { ReportDesignerProps } from "./ReportDesignerProps.ts";
import type { ReportTemplateOperation } from "./UseReportTemplate.ts";

/** Supplies toolbar state and commands for the report authoring session. */
export interface ReportDesignerToolbarProps
{
    readonly title: string;

    readonly saveLabel: string;

    readonly presets: ReportDesignerProps["presets"];

    readonly fields: readonly ReportDesignerField[];

    readonly operation: ReportTemplateOperation | null;

    readonly stationerySetup: boolean;

    readonly canWrite: boolean;

    readonly canPublish: boolean;

    readonly canPreview: boolean;

    readonly printing: boolean;

    readonly canUploadArtwork: boolean;

    readonly hasArtwork: boolean;

    readonly showGrid: boolean;

    readonly canSnap: boolean;

    readonly fullscreen: boolean;

    readonly onBack: (() => void) | undefined;

    readonly onPreset: (definition: ReportDefinition) => void;

    readonly onUpload: () => void;

    readonly onRemoveArtwork: () => void;

    readonly onSave: () => void;

    readonly onReopen: () => void;

    readonly onPublish: () => void;

    readonly onPreview: () => void;

    readonly onInsert: (key: string) => void;

    readonly onPageSetup: () => void;

    readonly onGrid: () => void;

    readonly onSnap: () => void;

    readonly onFullscreen: () => void;
}
