import type { ApiResponse, FileDownload } from "@citl/platform-core";
import type { ReportDefinition } from "#platform/shared/Reporting/ReportDefinition.ts";

/** Placement of artwork on its normalized A4 sheet. */
export type ReportArtworkPlacement = "page" | "header";

/** The saved draft and publication of the host's template. */
export interface ReportDesignerSnapshot
{
    readonly revisionNo: number;

    readonly publishedRevisionNo?: number | null;

    readonly definition?: ReportDefinition | null;
}

/** Host-owned template storage and server-side preview operations. */
export interface ReportDesignerApi
{
    readonly reopen: (signal: AbortSignal) => Promise<ApiResponse<ReportDesignerSnapshot>>;

    readonly save: (definition: ReportDefinition, expectedRevision: number, signal: AbortSignal) => Promise<ApiResponse<number>>;

    readonly publish: (expectedRevision: number, signal: AbortSignal) => Promise<ApiResponse<number>>;

    readonly preview: (definition: ReportDefinition, signal: AbortSignal) => Promise<FileDownload>;

    readonly previewPreprinted?: (definition: ReportDefinition, signal: AbortSignal) => Promise<FileDownload>;

    readonly readBackground?: (fileId: string, signal: AbortSignal) => Promise<ArrayBuffer>;

    readonly uploadBackground?: (file: File, signal: AbortSignal, placement?: ReportArtworkPlacement) => Promise<ApiResponse<string>>;
}
