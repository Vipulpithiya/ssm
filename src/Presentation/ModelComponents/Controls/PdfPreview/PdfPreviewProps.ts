import type { FileDownload } from "@citl/platform-core";

/** Configures preview, download and browser-viewer printing of a validated PDF. */
export interface PdfPreviewProps
{
    /** Provides a PDF fetched through the platform file transport. */
    readonly download: FileDownload;

    /** Names the embedded document for assistive technology. */
    readonly title?: string;
}
