import { isReportDefinition, isReportTextFontWeight } from "#platform/shared/Reporting/ReportDefinitionValidation.ts";
import type { ReportDefinition, ReportDetailColumn, ReportMarginsMm, ReportTextAlignment, ReportTextBand, ReportTextBandKey, ReportTextElement, ReportTextFontFamily, ReportTextFontWeight, ReportTextVerticalAlignment } from "#platform/shared/Reporting/ReportDefinition.ts";
import type { Plugin, Schema, Template, UIRenderProps } from "@pdfme/common";
import { loadReportFontAsync, ReportFontFamilyOptions, reportFontName } from "./ReportDesignerFontAssets.ts";
import { measure, mm, occupiedHeight, PaperHeight, PaperWidth, reportBandHeightRange, reservedHeight, type BandFrame, type ReportPageBand } from "./ReportPrintSpace.ts";

const Alignments = [ "left", "center", "right" ] as const;
const VerticalAlignments = [ "top", "middle", "bottom" ] as const;
const FieldToken = /\{([A-Z][A-Z0-9_]*)\}/gu;

const FontWeightOptions = [
    { label: "Thin (100)", value: 100 },
    { label: "Extra Light (200)", value: 200 },
    { label: "Light (300)", value: 300 },
    { label: "Regular (400)", value: 400 },
    { label: "Medium (500)", value: 500 },
    { label: "Semibold (600)", value: 600 },
    { label: "Bold (700)", value: 700 },
    { label: "Extra Bold (800)", value: 800 },
    { label: "Black (900)", value: 900 },
] as const;

/** The paper-space interval shared by the editor's dots and snapping. */
export const ReportGridSpacingMm = 5;

/** A host-defined placeholder and its initial band. */
export interface ReportDesignerField
{
    readonly Value: string;

    readonly Text: string;

    readonly Band: ReportTextBandKey;

    readonly Group?: string;
}

const DefaultText = {
    name: "",
    type: "text",
    content: "Type Something...",
    position: { x: 0, y: 0 },
    width: 45,
    height: 10,
    readOnly: false,
    rotate: undefined,
    opacity: undefined,
    alignment: "left",
    verticalAlignment: "top",
    fontSize: 13,
    fontFamily: 0,
    fontWeight: 400,
    textFormat: "plain",
    overflow: "visible",
    fontVariantFallback: "synthetic",
    lineHeight: 1,
    characterSpacing: 0,
    fontColor: "#000000",
    backgroundColor: "",
    borderColor: "#000000",
    borderWidth: { top: 0, right: 0, bottom: 0, left: 0 },
    padding: { top: 0, right: 0, bottom: 0, left: 0 },
    strikethrough: false,
    underline: false,
} satisfies Schema;

function getFontFamily(schema: Schema): ReportTextFontFamily
{
    const family = schema["fontFamily"];

    return family === 1 || family === 2 ? family : 0;
}

function getFontWeight(schema: Schema): ReportTextFontWeight
{
    const weight = schema["fontWeight"];

    return isReportTextFontWeight(weight) ? weight : 400;
}

/** Applies a field edit through pdfme's native change history. */
export type ReportFieldEditor = NonNullable<UIRenderProps<Schema>["onChange"]>;

/** Exposes the text properties the Platform renderer can preserve. */
export function createReportTextPlugin(text: Plugin, registerEditor: (name: string, schemaId: string, edit: ReportFieldEditor) => void, onError: (message: string) => void): Plugin
{
    return {
        ...text,
        ui: async (props): Promise<void> =>
        {
            const schemaId = props.schema["id"];
            if (typeof schemaId === "string" && props.onChange !== undefined && props.schema.readOnly !== true)
            {
                registerEditor(props.schema.name, schemaId, props.onChange);
            }

            const family = getFontFamily(props.schema);
            const weight = getFontWeight(props.schema);
            const fontName = reportFontName(family, weight);
            const { font } = props.options;
            const schema = { ...props.schema, fontName };
            if (font?.[fontName] !== undefined)
            {
                await text.ui({ ...props, schema });

                return;
            }

            const root = props.rootElement;
            const pending = new AbortController();
            const cancel = (): void =>
            {
                pending.abort();
            };
            root.addEventListener("beforeRemove", cancel, { once: true });
            try
            {
                const face = await loadReportFontAsync(family, weight);
                if (!pending.signal.aborted)
                {
                    await text.ui({ ...props, schema, options: { ...props.options, font: { ...font, [fontName]: face } } });
                }
            }
            catch
            {
                if (!pending.signal.aborted)
                {
                    onError("The report field font could not be loaded.");
                }
            }
            finally
            {
                root.removeEventListener("beforeRemove", cancel);
            }
        },
        propPanel: {
            defaultSchema: DefaultText,
            schema: {
                fontFamily: {
                    title: "Font family",
                    type: "number",
                    widget: "select",
                    props: { options: ReportFontFamilyOptions },
                    span: 24,
                },
                fontWeight: {
                    title: "Font weight",
                    type: "number",
                    widget: "select",
                    props: { options: FontWeightOptions },
                    span: 12,
                },
                fontSize: { title: "Font size (pt)", type: "number", widget: "inputNumber", props: { min: 1, max: 72 }, span: 12 },
                alignment: {
                    title: "Horizontal alignment",
                    type: "string",
                    widget: "select",
                    props: { options: [ { label: "Left", value: "left" }, { label: "Center", value: "center" }, { label: "Right", value: "right" } ] },
                    span: 12,
                },
                verticalAlignment: {
                    title: "Vertical alignment",
                    type: "string",
                    widget: "select",
                    props: { options: [ { label: "Top", value: "top" }, { label: "Middle", value: "middle" }, { label: "Bottom", value: "bottom" } ] },
                    span: 12,
                },
            },
        },
    };
}

function textBox(name: string, element: ReportTextElement, left: number, top: number): Schema
{
    return {
        ...DefaultText,
        name,
        position: { x: left + element.xMm, y: top + element.yMm },
        width: element.widthMm,
        height: element.heightMm,
        content: element.text,
        alignment: Alignments[element.alignment],
        fontSize: element.fontSizePoints,
        fontFamily: element.fontFamily ?? 0,
        fontWeight: element.fontWeight ?? (element.bold ? 700 : 400),
        verticalAlignment: VerticalAlignments[element.verticalAlignment ?? 0],
    };
}

/** Projects the saved report model and background into the canvas format. */
export function createPdfmeTemplate(definition: ReportDefinition, background: ArrayBuffer | null, stationerySetup: boolean): Template
{
    const { frames, tableTop } = measure(definition);
    const { top, right, bottom, left } = definition.margins;
    const schemas = frames.flatMap((frame) => definition[frame.key]?.elements.map((element, index) =>
        textBox(`${frame.key}-${index + 1}`, element, left, frame.top)) ?? []);
    let tableLeft = left;
    const staticSchema = stationerySetup ? [] : definition.details.columns.map((column) =>
    {
        const box = textBox(`table-${tableLeft}`, {
            xMm: 0,
            yMm: 1,
            widthMm: column.widthMm,
            heightMm: 6,
            text: column.heading,
            fontSizePoints: 9,
            alignment: column.alignment,
            bold: true,
        }, tableLeft, tableTop);
        tableLeft += column.widthMm;

        return { ...box, readOnly: true, backgroundColor: "#edf1f7" };
    });

    const padding: [ number, number, number, number ] = stationerySetup ? [ 0, 0, 0, 0 ] : [ top, right, bottom, left ];

    return { basePdf: background ?? { width: PaperWidth, height: PaperHeight, padding, staticSchema }, schemas: [ schemas ] };
}

function containingBand(frames: readonly BandFrame[], top: number, height: number): BandFrame | undefined
{
    return frames.find((frame) => frame.height > 0 && top >= mm(frame.top) && mm(top + height) <= mm(frame.top + frame.height));
}

function nearestGridEdges(start: number, end: number, minimum: number, maximum: number, minSize: number): { start: number; end: number } | null
{
    const first = Math.ceil(mm(minimum) / ReportGridSpacingMm);
    const last = Math.floor(mm(maximum) / ReportGridSpacingMm);
    const steps = Math.max(1, Math.ceil(minSize / ReportGridSpacingMm));
    const nearestEnd = Math.round(end / ReportGridSpacingMm);
    let result: { start: number; end: number } | null = null;
    let distance = Infinity;
    for (let line = first; line + steps <= last; line += 1)
    {
        const gridStart = line * ReportGridSpacingMm;
        const gridEnd = Math.min(last, Math.max(line + steps, nearestEnd)) * ReportGridSpacingMm;
        const movement = (gridStart - start) ** 2 + (gridEnd - end) ** 2;
        if (movement < distance)
        {
            result = { start: gridStart, end: gridEnd };
            distance = movement;
        }
    }

    return result;
}

function validateFields(content: string, band: ReportTextBandKey, fields: readonly ReportDesignerField[]): void
{
    for (const match of content.matchAll(FieldToken))
    {
        const field = match[1];
        const counter = field === "PAGE_NUMBER" || field === "TOTAL_PAGES";
        if (fields.some(({ Value }) => Value === field) && (!counter || band === "pageHeader" || band === "pageFooter"))
        {
            continue;
        }

        throw new Error("Use the report field picker. Page counters belong in a repeating page header or footer.");
    }
}

/** Aligns a field's four edges to the closest valid grid rectangle in its header or footer. */
export function snapReportField(schema: Schema, definition: ReportDefinition, fields: readonly ReportDesignerField[]): Pick<Schema, "position" | "width" | "height">
{
    const { frames } = measure(definition);
    const { x, y } = schema.position;
    const middle = y + schema.height / 2;
    const band = containingBand(frames, mm(y), mm(schema.height))
        ?? frames.find((frame) => frame.height > 0 && middle >= frame.top && middle < frame.top + frame.height);
    if (band === undefined)
    {
        throw new Error("Place the field in a header or footer before snapping it to the grid.");
    }

    validateFields(schema.content ?? "", band.key, fields);
    const { left, right } = definition.margins;
    const horizontal = nearestGridEdges(x, x + schema.width, left, PaperWidth - right, 0);
    const vertical = nearestGridEdges(y, y + schema.height, band.top, band.top + band.height, Number(schema["fontSize"]) * 25.4 / 72);
    if (horizontal === null || vertical === null)
    {
        throw new Error("The field needs more room in its header or footer to snap all four edges.");
    }

    return {
        position: { x: horizontal.start, y: vertical.start },
        width: horizontal.end - horizontal.start,
        height: vertical.end - vertical.start,
    };
}

function resizeLayoutWidth(definition: ReportDefinition, frames: readonly BandFrame[], fit: number): ReportDefinition
{
    const fitWidth = (value: number): number => Math.floor(value * fit * 1_000) / 1_000;
    const columns: ReportDetailColumn[] = [];
    for (const column of definition.details.columns)
    {
        columns.push({ ...column, widthMm: fitWidth(column.widthMm) });
    }
    const bands: Partial<Record<ReportTextBandKey, ReportTextBand>> = {};
    for (const { key } of frames)
    {
        const band = definition[key];
        if (band === undefined || band === null)
        {
            continue;
        }

        const elements: ReportTextElement[] = [];
        for (const element of band.elements)
        {
            elements.push({ ...element, xMm: fitWidth(element.xMm), widthMm: fitWidth(element.widthMm) });
        }
        bands[key] = { ...band, elements };
    }

    return { ...definition, details: { columns }, ...bands };
}

/** Reflows the current layout into the new printable area without dropping fields. */
export function updateReportMargins(definition: ReportDefinition, margins: ReportMarginsMm): ReportDefinition
{
    const { frames } = measure(definition);
    const width = PaperWidth - margins.left - margins.right;
    if (width <= 0 || margins.top + margins.bottom + reservedHeight(frames) > PaperHeight)
    {
        throw new Error("Leave enough space between the margins for the header, table and footer.");
    }

    let occupiedWidth = 0;
    for (const column of definition.details.columns)
    {
        occupiedWidth += column.widthMm;
    }
    for (const { key } of frames)
    {
        for (const element of definition[key]?.elements ?? [])
        {
            occupiedWidth = Math.max(occupiedWidth, element.xMm + element.widthMm);
        }
    }

    const fit = Math.min(1, width / occupiedWidth);
    const page = { ...definition, margins };
    const updated = fit === 1 ? page : resizeLayoutWidth(page, frames, fit);
    if (!isReportDefinition(updated))
    {
        throw new Error("These margins are too large for the current report layout.");
    }

    return updated;
}

/** Projects the editable sheet into the current Platform print definition. */
export function readPdfmeLayout(template: Template, definition: ReportDefinition, fields: readonly ReportDesignerField[]): ReportDefinition
{
    const sheet = template.schemas[0];
    if (template.schemas.length !== 1 || sheet === undefined)
    {
        throw new Error("Use one design sheet. The PDF service adds pages as the table grows.");
    }

    const { frames } = measure(definition);
    const elements: Record<ReportTextBandKey, ReportTextElement[]> = { pageHeader: [], reportHeader: [], reportFooter: [], pageFooter: [] };
    for (const schema of sheet)
    {
        const y = mm(schema.position.y);
        const height = mm(schema.height);
        const frame = containingBand(frames, y, height);
        if (schema.type !== "text" || frame === undefined)
        {
            throw new Error("Place each text box fully inside a header or footer band.");
        }

        const content = schema.content ?? "";
        validateFields(content, frame.key, fields);
        const alignment: ReportTextAlignment = schema["alignment"] === "center" ? 1 : schema["alignment"] === "right" ? 2 : 0;
        const verticalAlignment: ReportTextVerticalAlignment = schema["verticalAlignment"] === "middle" ? 1 : schema["verticalAlignment"] === "bottom" ? 2 : 0;
        const fontFamily = getFontFamily(schema);
        const fontWeight = getFontWeight(schema);
        elements[frame.key].push({
            xMm: mm(schema.position.x - definition.margins.left),
            yMm: mm(y - frame.top),
            widthMm: mm(schema.width),
            heightMm: height,
            text: content,
            fontSizePoints: Number(schema["fontSize"]),
            alignment,
            bold: fontWeight >= 700,
            ...(verticalAlignment === 0 ? {} : { verticalAlignment }),
            ...(fontFamily === 0 ? {} : { fontFamily }),
            ...(fontWeight === 400 || fontWeight === 700 ? {} : { fontWeight }),
        });
    }

    const edited: ReportDefinition = {
        ...definition,
        ...Object.fromEntries(frames.filter((frame) => frame.height > 0)
            .map((frame) => [ frame.key, { heightMm: frame.height, elements: elements[frame.key] } ])),
    };
    if (!isReportDefinition(edited))
    {
        throw new Error("Check that each text box fits its band and is tall enough for its font size.");
    }

    return edited;
}

/** Changes a report band while keeping its existing fields inside the printable area. */
export function updateReportBandHeight(definition: ReportDefinition, key: ReportPageBand, heightMm: number): ReportDefinition
{
    const { minimum, maximum } = reportBandHeightRange(definition, key);
    if (!Number.isFinite(heightMm) || heightMm < minimum || heightMm > maximum)
    {
        throw new Error("Keep the placed fields inside their band and leave space for the report body.");
    }

    return { ...definition, [key]: heightMm === 0 ? null : { heightMm, elements: definition[key]?.elements ?? [] } };
}

function findFieldSpace(elements: readonly ReportTextElement[], width: number, height: number, availableWidth: number, availableHeight: number): Pick<ReportTextElement, "xMm" | "yMm"> | null
{
    const lefts = [ 0, ...elements.map((element) => mm(element.xMm + element.widthMm)) ].toSorted((a, b) => a - b);
    const tops = [ 0, ...elements.map((element) => mm(element.yMm + element.heightMm)) ].toSorted((a, b) => a - b);
    for (const yMm of tops)
    {
        for (const xMm of lefts)
        {
            if (mm(xMm + width) <= mm(availableWidth) && mm(yMm + height) <= mm(availableHeight)
                && elements.every((element) => mm(xMm + width) <= mm(element.xMm) || xMm >= mm(element.xMm + element.widthMm)
                    || mm(yMm + height) <= mm(element.yMm) || yMm >= mm(element.yMm + element.heightMm)))
            {
                return { xMm, yMm };
            }
        }
    }

    return null;
}

/** Places a selected field into available space in its report band. */
export function insertReportField(definition: ReportDefinition, field: ReportDesignerField, stationerySetup: boolean): ReportDefinition
{
    const band = definition[field.Band];
    const elements = band?.elements ?? [];
    const bandHeight = band?.heightMm ?? 0;
    const available = PaperWidth - definition.margins.left - definition.margins.right;
    const width = Math.min(available, 62);
    const height = stationerySetup ? 6 : Math.min(6, bandHeight);
    const position = stationerySetup ? findFieldSpace(elements, width, height, available, bandHeight) ?? { xMm: 0, yMm: bandHeight }
        : { xMm: 0, yMm: Math.min(occupiedHeight(elements), bandHeight - height) };
    if (height <= 0)
    {
        throw new Error("Move existing fields or increase the header or footer space.");
    }

    const element: ReportTextElement = {
        ...position,
        widthMm: width,
        heightMm: height,
        text: `{${field.Value}}`,
        fontSizePoints: Math.min(10, Math.floor(height * 72 / 25.4)),
        alignment: 0,
        bold: false,
    };
    const updated: ReportDefinition = { ...definition, [field.Band]: {
        heightMm: Math.max(bandHeight, mm(position.yMm + height)),
        elements: [ ...elements, element ],
    } };
    if (!isReportDefinition(updated) || updated.margins.top + updated.margins.bottom + reservedHeight(measure(updated).frames) > PaperHeight + 1e-10)
    {
        throw new Error("Leave enough space for the report body before adding another field.");
    }

    return updated;
}

/** Absolute millimetre boundaries for editor-only guides. */
export function reportBandBoundaries(definition: ReportDefinition): readonly number[]
{
    return [ ...new Set(measure(definition).frames.filter(({ height }) => height > 0).flatMap(({ top, height }) => [ top, top + height ])) ];
}
