import { Flex, Typography } from "antd";
import { MediaTypeConstants, saveBrowserFile } from "@citl/platform-core";
import { Button } from "#platform/controls/Button/Button.tsx";
import { ErrorState } from "#platform/controls/ErrorState/ErrorState.tsx";
import { useObjectUrl } from "#platform/shared/Files/UseObjectUrl.ts";
import type { PdfPreviewProps } from "./PdfPreviewProps.ts";

/** Previews a PDF with native viewer printing and an explicit download fallback. */
export function PdfPreview({ download, title = "PDF report" }: PdfPreviewProps): React.JSX.Element | null
{
    const blobContentType = download.blob.type.split(";", 1)[0]?.trim().toLowerCase() ?? "";
    const isPdf = download.contentType === MediaTypeConstants.Pdf && blobContentType === MediaTypeConstants.Pdf && download.blob.size > 0;
    const url = useObjectUrl(isPdf ? download.blob : null);

    if (!isPdf)
    {
        return <ErrorState title="PDF unavailable" description="The supplied file is not a PDF document." />;
    }

    if (url === null)
    {
        return null;
    }

    const canPreview = typeof navigator === "undefined" || navigator.pdfViewerEnabled;

    return (
        <Flex vertical gap="small">
            <Flex align="center" gap="middle" wrap>
                <Button onClick={(): void =>
                {
                    saveBrowserFile(download, "report.pdf");
                }}>{"Download PDF"}</Button>
                <a href={url} target="_blank" rel="noopener noreferrer">{"Open PDF to print"}</a>
            </Flex>
            <Typography.Text type="secondary">{"Use the PDF viewer's Print action to choose your printer."}</Typography.Text>
            {canPreview
                ? <iframe src={url} title={title} style={{ border: 0, height: "70vh", minHeight: 400, width: "100%" }} />
                : <Typography.Text>{"Inline PDF preview is unavailable in this browser. Download the PDF to view and print it."}</Typography.Text>}
        </Flex>
    );
}
