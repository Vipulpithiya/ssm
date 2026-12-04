import { useCallback, useEffect, useRef, useState, type ChangeEvent, type CSSProperties } from "react";
import { Flex, Typography, theme } from "antd";
import type { FileDownload } from "@citl/platform-core";
import { Modal } from "#platform/controls/Modal/Modal.tsx";
import { PdfPreview } from "#platform/controls/PdfPreview/PdfPreview.tsx";
import { Spinner } from "#platform/controls/Spinner/Spinner.tsx";
import type { ReportDefinition, ReportMarginsMm } from "#platform/shared/Reporting/ReportDefinition.ts";
import type { ReportDesignerCanvasHandle } from "./ReportDesignerCanvasProps.ts";
import type { ReportArtworkPlacement } from "./ReportDesignerContracts.ts";
import type { ReportDesignerProps } from "./ReportDesignerProps.ts";
import { ReportDesignerEditor } from "./ReportDesignerEditor.tsx";
import { ReportDesignerToolbar } from "./ReportDesignerToolbar.tsx";
import { ReportPageSetup } from "./ReportPageSetup.tsx";
import type { ReportPageBand } from "./ReportPrintSpace.ts";
import { useReportDesignerFullscreen } from "./UseReportDesignerFullscreen.ts";
import { useReportTemplate, type ReportTemplateState } from "./UseReportTemplate.ts";
import styles from "./ReportDesigner.module.css";

interface Preview
{
    readonly file: FileDownload;

    readonly preprinted: boolean;
}

function reportPreferences(props: ReportDesignerProps): { stationerySetup: boolean; canEdit: boolean; canPublish: boolean; title: string; saveLabel: string }
{
    const { stationerySetup = false, canEdit = true, canPublish = true, title = "Report Designer", saveLabel = "Save layout" } = props;

    return { stationerySetup, canEdit, canPublish, title, saveLabel };
}

function renderReportStatus(state: ReportTemplateState): React.JSX.Element
{
    return <div className={styles.status}>
        <Flex align="center" gap="small" wrap>
            <output><Typography.Text type={state.error ? "danger" : "secondary"}>{state.message}</Typography.Text></output>
            {state.revisionNo !== null && state.revisionNo > 0 ? <Typography.Text type="secondary">{`Saved revision ${state.revisionNo}`}</Typography.Text> : null}
            {state.publishedRevisionNo === null ? null : <Typography.Text type="secondary">{`Published revision ${state.publishedRevisionNo}`}</Typography.Text>}
        </Flex>
    </div>;
}

function renderPdfPreview(preview: Preview | null, onClose: () => void): React.JSX.Element | null
{
    if (preview === null)
    {
        return null;
    }
    const title = preview.preprinted ? "Preprinted preview" : "Report preview";

    return <Modal open title={title} width={1000} footer={null} onClose={onClose}>
        <PdfPreview download={preview.file} title={title} />
    </Modal>;
}

function preloadReportDesignerCanvas(): void
{
    import("./ReportDesignerCanvas.tsx").catch((): undefined => undefined);
}

/** Authors an A4 sample and previews it through the Platform PDF renderer. */
export function ReportDesigner(props: ReportDesignerProps): React.JSX.Element
{
    const { initialDefinition, fields, api, presets, legacyStorageKey, onBack } = props;
    const { stationerySetup, canEdit, canPublish, title, saveLabel } = reportPreferences(props);
    const { token } = theme.useToken();
    const [ ready, setReady ] = useState(false);
    const [ download, setDownload ] = useState<Preview | null>(null);
    const [ editedLayout, setEditedLayout ] = useState<ReportDefinition | null>(null);
    const [ artworkPlacement, setArtworkPlacement ] = useState<ReportArtworkPlacement>("page");
    const [ printing, setPrinting ] = useState(false);
    const [ showGrid, setShowGrid ] = useState(true);
    const [ selectedFieldCanSnap, setSelectedFieldCanSnap ] = useState(false);
    const [ pageSetup, setPageSetup ] = useState<ReportMarginsMm | null>(null);
    const canvas = useRef<ReportDesignerCanvasHandle>(null);
    const fileInput = useRef<HTMLInputElement>(null);
    const request = useRef<AbortController | null>(null);
    const { fullscreen, toggleFullscreen } = useReportDesignerFullscreen(pageSetup !== null || download !== null);

    // Load the canvas in parallel with the saved layout.
    useEffect(preloadReportDesignerCanvas, []);

    const abortPreview = useCallback((): void =>
    {
        request.current?.abort();
        request.current = null;
    }, []);

    const clearPreview = useCallback((): void =>
    {
        abortPreview();
        setPrinting(false);
        setDownload(null);
    }, [ abortPreview ]);

    const resetCanvas = useCallback((): void =>
    {
        clearPreview();
        setReady(false);
        setSelectedFieldCanSnap(false);
        setEditedLayout(null);
    }, [ clearPreview ]);

    const template = useReportTemplate({ api, initialDefinition, legacyStorageKey, canEdit, canPublish, onEdit: clearPreview, onReplace: resetCanvas, onScopeEnd: abortPreview });
    const { state, operation, showError, showStatus } = template;

    function save(): void
    {
        try
        {
            const definition = canvas.current?.readLayout();
            if (definition !== undefined)
            {
                template.save(definition);
            }
        }
        catch (failure)
        {
            showError(failure instanceof Error ? failure.message : "The layout could not be saved.");
        }
    }

    function openPageSetup(): void
    {
        try
        {
            setPageSetup(canvas.current?.readLayout().margins ?? null);
        }
        catch (failure)
        {
            showError(failure instanceof Error ? failure.message : "Page setup could not be opened.");
        }
    }

    function applyMargins(margins: ReportMarginsMm): void
    {
        canvas.current?.applyMargins(margins);
        setPageSetup(null);
    }

    function insertField(key: string): void
    {
        const field = fields.find((option) => option.Value === key);
        if (field === undefined)
        {
            return;
        }

        try
        {
            canvas.current?.addField(field);
        }
        catch (failure)
        {
            showError(failure instanceof Error ? failure.message : "The field could not be added.");
        }
    }

    function resizeBand(band: ReportPageBand, heightMm: number): void
    {
        try
        {
            canvas.current?.resizeBand(band, heightMm);
        }
        catch (failure)
        {
            showError(failure instanceof Error ? failure.message : "The print space could not be changed.");
        }
    }

    function chooseArtwork(): void
    {
        fileInput.current?.click();
    }

    function uploadArtwork(event: ChangeEvent<HTMLInputElement>): void
    {
        const file = event.currentTarget.files?.item(0);
        event.currentTarget.value = "";
        if (file === null || file === undefined)
        {
            return;
        }

        try
        {
            const current = canvas.current?.readLayout();
            if (current !== undefined)
            {
                template.upload(current, file, artworkPlacement);
            }
        }
        catch (failure)
        {
            showError(failure instanceof Error ? failure.message : "The letterhead could not be uploaded.");
        }
    }

    function removeArtwork(): void
    {
        try
        {
            const current = canvas.current?.readLayout();
            if (current !== undefined)
            {
                template.replace({ ...current, backgroundFileId: null }, null);
            }
        }
        catch (failure)
        {
            showError(failure instanceof Error ? failure.message : "The artwork could not be removed.");
        }
    }

    function snapSelectedField(): void
    {
        try
        {
            if (canvas.current?.snapSelectedField() === false)
            {
                showStatus("The field is already aligned to the grid.");
            }
        }
        catch (failure)
        {
            showError(failure instanceof Error ? failure.message : "The selected field could not be snapped.");
        }
    }

    function preview(preprinted: boolean): void
    {
        const render = preprinted ? api.previewPreprinted : api.preview;
        const editor = canvas.current;
        if (request.current !== null || editor === null || render === undefined)
        {
            return;
        }

        const controller = new AbortController();
        const signal = controller.signal;
        request.current = controller;
        setPrinting(true);
        setDownload(null);

        function complete(): void
        {
            if (request.current === controller)
            {
                request.current = null;
                setPrinting(false);
            }
        }

        Promise.resolve().then(() => render(editor.readLayout(), signal)).then((result): void =>
        {
            if (!signal.aborted)
            {
                setDownload({ file: result, preprinted });
                showStatus("PDF preview ready.");
            }
            complete();
        }, (failure: unknown): void =>
        {
            if (!signal.aborted)
            {
                showError(failure instanceof Error ? failure.message : "The report could not be generated.");
            }
            complete();
        });
    }

    function previewPdf(): void
    {
        preview(false);
    }

    function previewPreprinted(): void
    {
        preview(true);
    }

    if (state === null)
    {
        return <Spinner fullscreen size="large" description="Loading report template" />;
    }

    const busy = operation !== null;
    const canPreview = ready && !busy;
    const canWrite = canEdit && canPreview && state.revisionNo !== null;
    const canUploadArtwork = api.uploadBackground !== undefined && api.readBackground !== undefined;
    const appearance: CSSProperties & Record<`--report-${string}`, string> = {
        "--report-surface-bg": token.colorBgContainer,
        "--report-guide-color": token.colorPrimary,
        "--report-toolbar-bg": token.colorFillAlter,
        "--report-surface-border": token.colorBorderSecondary,
        "--report-surface-radius": `${token.borderRadiusLG}px`,
        "--report-surface-layer": String(token.zIndexPopupBase - 1),
    };

    return (
        <section className={styles.surface} data-fullscreen={fullscreen} style={appearance} aria-label={title}>
            {canUploadArtwork ? <input ref={fileInput} hidden type="file"
                accept={artworkPlacement === "header" ? "image/png,image/jpeg" : "application/pdf,image/png,image/jpeg"} onChange={uploadArtwork} /> : null}
            <ReportDesignerToolbar title={title} saveLabel={saveLabel} presets={presets} fields={fields} operation={operation}
                stationerySetup={stationerySetup} canWrite={canWrite} canPublish={template.canPublishRevision && canPreview}
                canPreview={canPreview} printing={printing} canUploadArtwork={canUploadArtwork} hasArtwork={(state.definition.backgroundFileId ?? "") !== ""}
                showGrid={showGrid} canSnap={selectedFieldCanSnap} fullscreen={fullscreen} onBack={onBack}
                onPreset={(definition): void =>
                {
                    template.replace(definition, null);
                }} onUpload={chooseArtwork} onRemoveArtwork={removeArtwork}
                onSave={save} onReopen={template.reopen} onPublish={template.publish} onPreview={previewPdf} onInsert={insertField}
                onPageSetup={openPageSetup} onGrid={(): void =>
                {
                    setShowGrid((visible) => !visible);
                }} onSnap={snapSelectedField} onFullscreen={toggleFullscreen} />
            <ReportDesignerEditor state={state} editedLayout={editedLayout} fields={fields} stationerySetup={stationerySetup}
                showGrid={showGrid} editable={canWrite} busy={busy} canEdit={canEdit} artworkPlacement={artworkPlacement}
                canUploadArtwork={canUploadArtwork} canPreview={canPreview} canPreviewPreprinted={api.previewPreprinted !== undefined}
                printing={printing} onArtworkPlacement={setArtworkPlacement} onUpload={chooseArtwork} onRemoveArtwork={removeArtwork}
                onPreviewPreprinted={previewPreprinted} onInsert={insertField} onResize={resizeBand} ref={canvas}
                onChange={template.markEdited} onLayoutChange={setEditedLayout} onSave={template.save}
                onError={showError} onReady={setReady} onSelectionChange={setSelectedFieldCanSnap} />
            {renderReportStatus(state)}
            {pageSetup === null ? null : <ReportPageSetup margins={pageSetup} onApply={applyMargins} onClose={(): void =>
            {
                setPageSetup(null);
            }} />}
            {renderPdfPreview(download, (): void =>
            {
                setDownload(null);
            })}
        </section>
    );
}
