import type { ReactNode } from "react";
import type { ResultFeedbackKind } from "#platform/shared/Feedback/FeedbackKind.ts";

/** Visual states supported by the operation result modal dialog body. */
export type DialogKind = ResultFeedbackKind | "confirm";

/** Configures the reusable modal dialog presentation. */
export interface DialogProps
{
    readonly children?: ReactNode;

    readonly kind: DialogKind;

    readonly message?: ReactNode;

    readonly resultData?: ReactNode;

    readonly title?: ReactNode;
}
