import type { ReportDefinition } from "#platform/shared/Reporting/ReportDefinition.ts";
import type { ReportDesignerField } from "./PdfmeReportLayout.ts";
import type { ReportDesignerApi } from "./ReportDesignerContracts.ts";

/** Configures the reusable editor for a report owned by an application. */
export interface ReportDesignerProps
{
    readonly initialDefinition: ReportDefinition;

    readonly fields: readonly ReportDesignerField[];

    readonly api: ReportDesignerApi;

    readonly stationerySetup?: boolean;

    readonly presets?: readonly { readonly name: string; readonly definition: ReportDefinition }[];

    readonly canEdit?: boolean;

    readonly canPublish?: boolean;

    readonly legacyStorageKey?: string;

    readonly title?: string;

    readonly saveLabel?: string;

    readonly onBack?: () => void;
}
