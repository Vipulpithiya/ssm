import { lazy, Suspense } from "react";
import { Spinner } from "#platform/controls/Spinner/Spinner.tsx";
import { ReportStationeryPanel } from "./ReportStationeryPanel.tsx";
import type { ReportDesignerEditorProps } from "./ReportDesignerEditorProps.ts";
import styles from "./ReportDesigner.module.css";

const ReportDesignerCanvas = lazy(() => import("./ReportDesignerCanvas.tsx").then((module) => ({ default: module.ReportDesignerCanvas })));

/** Composes the lazy report canvas with the optional stationery panel. */
export function ReportDesignerEditor(props: ReportDesignerEditorProps): React.JSX.Element
{
    const { state, fields, stationerySetup, editable, artworkPlacement, busy, canEdit, canPreview, printing } = props;

    return <div className={styles.editorLayout}>
        {stationerySetup ? <ReportStationeryPanel layout={props.editedLayout ?? state.definition} fields={fields} editable={editable}
            artworkPlacement={artworkPlacement} onArtworkPlacement={props.onArtworkPlacement}
            onUpload={props.canUploadArtwork ? props.onUpload : undefined} onRemoveArtwork={props.onRemoveArtwork}
            onPreviewPreprinted={props.canPreviewPreprinted ? props.onPreviewPreprinted : undefined}
            previewing={!canPreview || printing} onInsert={props.onInsert} onResize={props.onResize} /> : null}
        <div className={styles.canvasArea} inert={busy || !canEdit}>
            <Suspense fallback={<div className={styles.loading}><Spinner description="Loading report designer" /></div>}>
                <ReportDesignerCanvas key={state.opened} definition={state.definition} showGrid={props.showGrid} background={state.background}
                    fields={fields} stationerySetup={stationerySetup} editable={editable} ref={props.ref} onChange={props.onChange}
                    onLayoutChange={props.onLayoutChange} onSave={props.onSave} onError={props.onError}
                    onReady={props.onReady} onSelectionChange={props.onSelectionChange} />
            </Suspense>
        </div>
    </div>;
}
