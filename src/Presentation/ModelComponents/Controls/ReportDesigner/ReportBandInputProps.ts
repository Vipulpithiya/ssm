import type { ReportDefinition } from "#platform/shared/Reporting/ReportDefinition.ts";
import type { ReportPageBand } from "./ReportPrintSpace.ts";

/** Binds a single printable band height to the report layout. */
export interface ReportBandInputProps
{
    readonly label: string;

    readonly definition: ReportDefinition;

    readonly band: ReportPageBand;

    readonly disabled: boolean;

    readonly resize: (band: ReportPageBand, heightMm: number) => void;
}
