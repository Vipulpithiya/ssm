
import type { ReportMarginsMm } from "#platform/shared/Reporting/ReportDefinition.ts";

/** Applies edits to the four report margins. */
export interface ReportPageSetupProps
{
    readonly margins: ReportMarginsMm;

    readonly onApply: (margins: ReportMarginsMm) => void;

    readonly onClose: () => void;
}
