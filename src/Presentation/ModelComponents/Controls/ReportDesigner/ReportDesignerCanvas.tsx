import { useCallback, useEffect, useImperativeHandle, useRef, useState, type CSSProperties } from "react";
import { theme, type GlobalToken } from "antd";
import type { DesignerProps, Font, Plugin, PluginRegistry } from "@pdfme/common";
import { Designer } from "@pdfme/ui";
import { ErrorState } from "#platform/controls/ErrorState/ErrorState.tsx";
import { Spinner } from "#platform/controls/Spinner/Spinner.tsx";
import type { ReportDefinition, ReportMarginsMm } from "#platform/shared/Reporting/ReportDefinition.ts";
import { createPdfmeTemplate, createReportTextPlugin, insertReportField, readPdfmeLayout, reportBandBoundaries, ReportGridSpacingMm, snapReportField, updateReportBandHeight, updateReportMargins, type ReportFieldEditor } from "./PdfmeReportLayout.ts";
import { ReportCanvasGuides } from "./ReportCanvasGuides.tsx";
import { loadReportFontAsync, reportFontName } from "./ReportDesignerFontAssets.ts";
import type { ReportPageBand } from "./ReportPrintSpace.ts";
import type { ReportDesignerCanvasProps } from "./ReportDesignerCanvasProps.ts";
import styles from "./ReportDesigner.module.css";

const ForwardedTokens = [
    "colorPrimary",
    "colorPrimaryHover",
    "colorPrimaryActive",
    "colorText",
    "colorTextSecondary",
    "colorTextTertiary",
    "colorBgBase",
    "colorBgLayout",
    "colorBgContainer",
    "colorBgElevated",
    "colorBorder",
    "colorBorderSecondary",
    "colorSplit",
    "fontFamily",
    "fontSize",
    "fontWeightStrong",
    "borderRadius",
    "controlHeight",
] as const satisfies readonly (keyof GlobalToken)[];

function designerTheme(token: GlobalToken): { readonly token: Record<string, string | number> }
{
    return { token: Object.fromEntries(ForwardedTokens.map((key) => [ key, token[key] ])) };
}

const CssPixelsPerMillimeter = 96 / 25.4;

function createCanvasEditor(props: DesignerProps, registerEditor: (name: string, schemaId: string, edit: ReportFieldEditor) => void, onError: (message: string) => void): Designer
{
    let registry: PluginRegistry | undefined;

    class CanvasDesigner extends Designer
    {
        protected override getPluginsRegistry(): PluginRegistry
        {
            if (registry === undefined)
            {
                // Use the text renderer already bundled with pdfme's designer.
                const text = super.getPluginsRegistry().findByType("text");
                if (text === undefined)
                {
                    throw new Error("The report text editor could not be loaded.");
                }
                const plugin = createReportTextPlugin(text, registerEditor, onError);
                registry = {
                    plugins: { Text: plugin },
                    exists: (): boolean => true,
                    values: (): Plugin[] => [ plugin ],
                    entries: (): [ string, Plugin ][] => [ [ "Text", plugin ] ],
                    findByType: (type): Plugin | undefined => type === "text" ? plugin : undefined,
                    findWithLabelByType: (type): [ string, Plugin | undefined ] => type === "text" ? [ "Text", plugin ] : [ "", undefined ],
                };
            }

            return registry;
        }
    }

    return new CanvasDesigner(props);
}

/** Hosts one A4 design sheet and projects its edits into the report definition. */
export function ReportDesignerCanvas({ definition, showGrid, background, fields, stationerySetup, editable, onChange, onLayoutChange, onSave, onError, onReady, onSelectionChange, ref }: ReportDesignerCanvasProps): React.JSX.Element
{
    const { token } = theme.useToken();
    const host = useRef<HTMLDivElement>(null);
    const designer = useRef<Designer | null>(null);
    const layout = useRef(definition);
    const publishedLayout = useRef<string | null>(null);
    const fieldEditors = useRef<Map<string, { schemaId: string; edit: ReportFieldEditor }> | null>(null);
    const [ initialTheme ] = useState(() => designerTheme(token));
    const [ editedLayout, setEditedLayout ] = useState<ReportDefinition | null>(null);
    const [ ready, setReady ] = useState(false);
    const [ error, setError ] = useState(false);

    const shareLayout = useCallback((next: ReportDefinition): void =>
    {
        const serialized = JSON.stringify(next);
        if (serialized !== publishedLayout.current)
        {
            publishedLayout.current = serialized;
            setEditedLayout(next);
            onLayoutChange(next);
            onChange();
        }
    }, [ onChange, onLayoutChange ]);

    const loadLayout = useCallback((editor: Designer, next: ReportDefinition): void =>
    {
        layout.current = next;
        editor.updateTemplate(createPdfmeTemplate(next, background, stationerySetup));
        shareLayout(next);
    }, [ background, shareLayout, stationerySetup ]);

    const applyMargins = useCallback((margins: ReportMarginsMm): void =>
    {
        const editor = designer.current;
        if (editor === null)
        {
            throw new Error("The report designer is still loading.");
        }

        const current = readPdfmeLayout(editor.getTemplate(), layout.current, fields);
        if (current.margins.top !== margins.top || current.margins.right !== margins.right
            || current.margins.bottom !== margins.bottom || current.margins.left !== margins.left)
        {
            loadLayout(editor, updateReportMargins(current, margins));
        }
    }, [ fields, loadLayout ]);

    const resizeBand = useCallback((band: ReportPageBand, heightMm: number): void =>
    {
        const editor = designer.current;
        if (editor !== null && (layout.current[band]?.heightMm ?? 0) !== heightMm)
        {
            const current = readPdfmeLayout(editor.getTemplate(), layout.current, fields);
            loadLayout(editor, updateReportBandHeight(current, band, heightMm));
        }
    }, [ fields, loadLayout ]);

    useEffect(() =>
    {
        const container = host.current;
        if (container === null)
        {
            return undefined;
        }

        const editors = new Map<string, { schemaId: string; edit: ReportFieldEditor }>();
        fieldEditors.current = editors;
        publishedLayout.current = JSON.stringify(definition);
        let active = true;
        let editor: Designer | undefined;
        let selected: ReturnType<Designer["getSelectedSchemas"]>[number] | undefined;

        function open(font: Font, domContainer: HTMLDivElement): void
        {
            const template = createPdfmeTemplate(definition, background, stationerySetup);
            editor = createCanvasEditor({
                domContainer,
                template,
                options: {
                    theme: initialTheme,
                    font,
                    zoomLevel: 1,
                    rightSidebarWidth: stationerySetup ? 360 : 300,
                    sidebarOpen: domContainer.clientWidth > 720,
                },
            }, (name, schemaId, edit): void =>
            {
                editors.set(name, { schemaId, edit });
                if (selected?.name === name && selected.schemaId === schemaId)
                {
                    onSelectionChange(true);
                }
            }, onError);
            editor.onChangeSelection(({ schemas }) =>
            {
                selected = schemas.length === 1 ? schemas[0] : undefined;
                onSelectionChange(selected !== undefined && editors.get(selected.name)?.schemaId === selected.schemaId);
            });
            editor.onChangeTemplate((next) =>
            {
                const names = new Set(next.schemas.flatMap((page) => page.map((field) => field.name)));
                for (const name of editors.keys())
                {
                    if (!names.has(name))
                    {
                        editors.delete(name);
                    }
                }

                try
                {
                    shareLayout(readPdfmeLayout(next, layout.current, fields));
                }
                catch
                {
                    onChange();
                }
            });
            editor.onSaveTemplate((saved) =>
            {
                try
                {
                    onSave(readPdfmeLayout(saved, layout.current, fields));
                }
                catch (failure)
                {
                    onError(failure instanceof Error ? failure.message : "The layout could not be saved.");
                }
            });
            designer.current = editor;
            setReady(true);
            onReady(true);
        }

        loadReportFontAsync(0, 400).then((fallback): void =>
        {
            if (active)
            {
                open({ [reportFontName(0, 400)]: fallback }, container);
            }
        }).catch((): void =>
        {
            if (active)
            {
                setError(true);
            }
        });

        return (): void =>
        {
            active = false;
            editor?.destroy();
            designer.current = null;
            fieldEditors.current = null;
            editors.clear();
        };
    }, [ background, definition, fields, initialTheme, onChange, onError, onReady, onSave, onSelectionChange, shareLayout, stationerySetup ]);

    useEffect(() =>
    {
        if (ready)
        {
            designer.current?.updateOptions({ theme: designerTheme(token) });
        }
    }, [ ready, token ]);

    useImperativeHandle(ref, () =>
    {
        function getEditor(): Designer
        {
            const editor = designer.current;
            if (editor === null)
            {
                throw new Error("The report designer is still loading.");
            }

            return editor;
        }

        return {
            readLayout: (): ReportDefinition => readPdfmeLayout(getEditor().getTemplate(), layout.current, fields),
            addField: (field): void =>
            {
                const editor = getEditor();
                const template = editor.getTemplate();
                const fieldToken = `{${field.Value}}`;
                const placed = stationerySetup ? template.schemas[0]?.find((schema) => schema.content?.includes(fieldToken) === true) : undefined;
                if (placed !== undefined)
                {
                    editor.selectSchemas(placed.name, { pageIndex: 0, scroll: true });

                    return;
                }

                const current = readPdfmeLayout(template, layout.current, fields);
                const updated = insertReportField(current, field, stationerySetup);
                loadLayout(editor, updated);
                const name = `${field.Band}-${updated[field.Band]?.elements.length ?? 0}`;
                requestAnimationFrame((): void =>
                {
                    if (designer.current === editor)
                    {
                        editor.selectSchemas(name, { pageIndex: 0, scroll: true });
                    }
                });
            },
            applyMargins,
            resizeBand,
            snapSelectedField: (): boolean =>
            {
                const selection = getEditor().getSelectedSchemas();
                const field = selection.length === 1 ? selection[0] : undefined;
                const boundEditor = field === undefined ? undefined : fieldEditors.current?.get(field.name);
                if (field === undefined || boundEditor === undefined || boundEditor.schemaId !== field.schemaId)
                {
                    throw new Error("Select one editable report field to snap.");
                }

                const schema = field.schema;
                const { position, width, height } = snapReportField(schema, layout.current, fields);
                if (schema.position.x === position.x && schema.position.y === position.y && schema.width === width && schema.height === height)
                {
                    return false;
                }

                boundEditor.edit([
                    { key: "position.x", value: position.x },
                    { key: "position.y", value: position.y },
                    { key: "width", value: width },
                    { key: "height", value: height },
                ]);

                return true;
            },
        };
    }, [ applyMargins, fields, loadLayout, resizeBand, stationerySetup ]);

    const liveLayout = editedLayout ?? definition;
    const appearance: CSSProperties & Record<`--report-${string}`, string> = {
        "--report-designer-font": token.fontFamily,
        "--report-grid-pitch": `${ReportGridSpacingMm * CssPixelsPerMillimeter}px`,
        "--report-margin-color": token.colorError,
        "--report-band-guides": stationerySetup ? "none" : reportBandBoundaries(liveLayout)
            .map((line) => `linear-gradient(#c6d1df, #c6d1df) left ${line * CssPixelsPerMillimeter}px / 100% 1px no-repeat`).join(", "),
    };

    return (
        <>
            {error ? <ErrorState title="Report Designer unavailable" description="The designer or its fonts could not be loaded." /> : null}
            <div className={styles.workspace} style={appearance} data-grid={showGrid} data-stationery={stationerySetup} hidden={error}>
                <div ref={host} className={styles.designer} aria-label="Report canvas" />
                {ready && stationerySetup ? <ReportCanvasGuides host={host} definition={liveLayout} disabled={!editable}
                    onResize={(key, distance): void =>
                    {
                        try
                        {
                            if (key === "pageHeader" || key === "pageFooter")
                            {
                                resizeBand(key, distance);
                            }
                            else
                            {
                                applyMargins({ ...layout.current.margins, [key]: distance });
                            }
                        }
                        catch (failure)
                        {
                            onError(failure instanceof Error ? failure.message : "The guide could not be moved.");
                        }
                    }} /> : null}
                {!ready && !error ? <div className={styles.loading}><Spinner description="Loading report designer" /></div> : null}
            </div>
        </>
    );
}
