import type { ReactNode } from "react";
import type { PlatformFeedbackKey, ResultFeedbackKind } from "#platform/shared/Feedback/FeedbackKind.ts";

/** Represents one field or section containing validation messages. */
export interface ValidationIssue
{
    readonly key: PlatformFeedbackKey;

    readonly field: ReactNode;

    readonly messages: readonly ReactNode[];
}

/** Configures a centred operation result result dialog. */
export interface ResultDialogOptions
{
    readonly kind: ResultFeedbackKind;

    readonly message: ReactNode;

    readonly resultData?: ReactNode;

    readonly title?: ReactNode;

    readonly okText?: ReactNode;

    readonly onOk?: () => void | Promise<void>;
}

/** Configures a centred confirmation dialog. */
export interface ConfirmationDialogOptions
{
    readonly message: ReactNode;

    readonly title: ReactNode;

    readonly confirmText?: ReactNode;

    readonly cancelText?: ReactNode;

    readonly danger?: boolean;

    readonly onConfirm?: () => void | Promise<void>;

    readonly onCancel?: () => void;
}

/** Configures a validation-summary dialog. */
export interface ValidationDialogOptions
{
    readonly issues: readonly ValidationIssue[];

    readonly title?: ReactNode;

    readonly okText?: ReactNode;
}

/** Controls one currently open dialog. */
export interface PlatformDialogHandle
{
    readonly destroy: () => void;
}

/** Exposes headless dialog operations implemented by the default Ant Design adapter. */
export interface PlatformDialogApi
{
    readonly result: (options: ResultDialogOptions) => PlatformDialogHandle;

    readonly confirm: (options: ConfirmationDialogOptions) => PlatformDialogHandle;

    readonly validation: (options: ValidationDialogOptions) => PlatformDialogHandle;
}
