export { isReportDefinition } from "#platform/shared/Reporting/ReportDefinitionValidation.ts";
export { ReportDesigner } from "#platform/controls/ReportDesigner/ReportDesigner.tsx";
/** Host-owned report artwork and storage contracts. */
export type { ReportArtworkPlacement, ReportDesignerApi, ReportDesignerSnapshot } from "#platform/controls/ReportDesigner/ReportDesignerContracts.ts";
/** Inputs for the shared report layout editor. */
export type { ReportDesignerProps } from "#platform/controls/ReportDesigner/ReportDesignerProps.ts";
/** Fields offered by the host application. */
export type { ReportDesignerField } from "#platform/controls/ReportDesigner/PdfmeReportLayout.ts";
/** The portable report definition shared with print adapters. */
export type { ReportDefinition, ReportDetailColumn, ReportMarginsMm, ReportTextAlignment, ReportTextBand, ReportTextBandKey, ReportTextElement, ReportTextFontFamily, ReportTextFontWeight, ReportTextVerticalAlignment } from "#platform/shared/Reporting/ReportDefinition.ts";
