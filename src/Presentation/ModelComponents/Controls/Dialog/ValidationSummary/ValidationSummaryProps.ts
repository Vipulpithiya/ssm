import type { ValidationIssue } from "#platform/controls/Dialog/DialogApi.ts";

/** Configures the validation messages rendered inside a modal dialog. */
export interface ValidationSummaryProps
{
    readonly issues: readonly ValidationIssue[];
}
