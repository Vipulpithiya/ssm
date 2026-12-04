import type { FileValidationResult } from "#platform/shared/Files/FileContracts.ts";

/** Configures one shared circular profile-image editor. */
export interface ProfileImageFieldProps
{
    /** Accessible image and action subject, such as Company logo or Login picture. */
    readonly subject: string;

    /** Gets whether image changes are disabled. */
    readonly disabled: boolean;

    /** Gets the active or selected file identifier. */
    readonly fileId: string | null;

    /** Gets the selected replacement file collection. */
    readonly files: readonly File[];

    /** Gets whether the active image is loading. */
    readonly isLoading: boolean;

    /** Gets the active image Blob. */
    readonly image: Blob | null;

    /** Gets the current browser-side validation message. */
    readonly validationMessage: string | null;

    /** Receives the validated replacement selection. */
    readonly onFilesChange: (result: FileValidationResult) => void;

    /** Removes the active image reference. */
    readonly onRemoveCurrent: () => void;
}
