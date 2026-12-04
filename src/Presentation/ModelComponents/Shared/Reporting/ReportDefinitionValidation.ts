import { A4HeightMm, A4WidthMm, ReportTextFontWeights, type ReportDefinition, type ReportDetailColumn, type ReportMarginsMm, type ReportTextAlignment, type ReportTextFontWeight } from "./ReportDefinition.ts";

function isRecord(value: unknown): value is Record<string, unknown>
{
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonnegative(value: unknown): value is number
{
    return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isPositive(value: unknown): value is number
{
    return isNonnegative(value) && value > 0;
}

function isAlignment(value: unknown): value is ReportTextAlignment
{
    return value === 0 || value === 1 || value === 2;
}

/** Validates a stored numeric report weight against supported faces. */
export function isReportTextFontWeight(value: unknown): value is ReportTextFontWeight
{
    return ReportTextFontWeights.some((weight) => weight === value);
}

function hasMargins(value: unknown): value is ReportMarginsMm
{
    return isRecord(value) && isNonnegative(value["top"]) && isNonnegative(value["right"])
        && isNonnegative(value["bottom"]) && isNonnegative(value["left"]);
}

function isColumn(value: unknown): value is ReportDetailColumn
{
    return isRecord(value) && typeof value["fieldKey"] === "string" && value["fieldKey"].trim() !== ""
        && typeof value["heading"] === "string" && value["heading"].trim() !== ""
        && isPositive(value["widthMm"]) && isAlignment(value["alignment"]);
}

function fits(actual: number, limit: number): boolean
{
    return actual <= limit + 1e-10;
}

function hasDetailColumns(columns: unknown, widthMm: number): boolean
{
    if (!Array.isArray(columns) || columns.length === 0)
    {
        return false;
    }

    let width = 0;
    for (const column of columns)
    {
        if (!isColumn(column))
        {
            return false;
        }
        width += column.widthMm;
    }

    return fits(width, widthMm);
}

function hasValidBackground(value: unknown): boolean
{
    return value === null || value === undefined || (typeof value === "string" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(value));
}

function isBand(value: unknown, widthMm: number, maxHeightMm: number): boolean
{
    if (value === undefined || value === null)
    {
        return true;
    }

    if (!isRecord(value) || !isPositive(value["heightMm"]) || value["heightMm"] > maxHeightMm || !Array.isArray(value["elements"]))
    {
        return false;
    }

    const heightMm = value["heightMm"];

    return value["elements"].every((element: unknown) =>
        isRecord(element) && typeof element["text"] === "string" && typeof element["bold"] === "boolean"
        && isAlignment(element["alignment"]) && isNonnegative(element["xMm"]) && isNonnegative(element["yMm"])
        && (element["verticalAlignment"] === undefined || isAlignment(element["verticalAlignment"]))
        && (element["fontFamily"] === undefined || isAlignment(element["fontFamily"]))
        && (element["fontWeight"] === undefined || isReportTextFontWeight(element["fontWeight"]))
        && isPositive(element["widthMm"]) && isPositive(element["heightMm"]) && isPositive(element["fontSizePoints"])
        && fits(element["xMm"] + element["widthMm"], widthMm) && fits(element["yMm"] + element["heightMm"], heightMm)
        && fits(element["fontSizePoints"] * 25.4 / 72, element["heightMm"]));
}

/** Checks a parsed version 1 report definition before it is edited or printed. */
export function isReportDefinition(value: unknown): value is ReportDefinition
{
    if (!isRecord(value) || value["schemaVersion"] !== 1 || typeof value["title"] !== "string" || value["title"].trim() === ""
        || !hasMargins(value["margins"]) || !isRecord(value["details"]))
    {
        return false;
    }

    if (!hasValidBackground(value["backgroundFileId"]))
    {
        return false;
    }

    const { top, right, bottom, left } = value["margins"];
    const widthMm = A4WidthMm - left - right;
    const heightMm = A4HeightMm - top - bottom;
    const columns: unknown = value["details"]["columns"];
    if (widthMm <= 0 || heightMm <= 0 || !hasDetailColumns(columns, widthMm)
        || !isBand(value["pageHeader"], widthMm, heightMm) || !isBand(value["pageFooter"], widthMm, heightMm))
    {
        return false;
    }

    let bodyHeightMm = heightMm;
    for (const key of [ "pageHeader", "pageFooter" ])
    {
        const band = value[key];
        if (isRecord(band) && isPositive(band["heightMm"]))
        {
            bodyHeightMm -= band["heightMm"];
        }
    }

    return bodyHeightMm > 0 && isBand(value["reportHeader"], widthMm, bodyHeightMm) && isBand(value["reportFooter"], widthMm, bodyHeightMm);
}
