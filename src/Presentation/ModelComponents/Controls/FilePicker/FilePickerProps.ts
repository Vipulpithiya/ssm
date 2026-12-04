import type { ReactNode } from "react";
import type { FileValidationOptions, FileValidationResult } from "#platform/shared/Files/FileContracts.ts";

/** Selects the default file behavior or image-only behavior with previews. */
export type FilePickerKind = "file" | "image";

/** Configures the shared controlled browser file picker. */
export interface FilePickerProps
{
    readonly accept?: string | undefined;

    readonly disabled?: boolean | undefined;

    readonly emptyDescription?: ReactNode | undefined;

    readonly files: readonly File[];

    readonly inputLabel: string;

    /** Overrides the visible button text while preserving its accessible input label. */
    readonly buttonLabel?: ReactNode | undefined;

    /** Shows upload progress supplied by the caller and prevents another selection. */
    readonly loading?: boolean | undefined;

    readonly kind?: FilePickerKind | undefined;

    readonly multiple?: boolean | undefined;

    readonly onChange: (result: FileValidationResult) => void;

    readonly preview?: boolean | undefined;

    readonly previewAlt?: ((file: File) => string) | undefined;

    readonly previewSize?: number | undefined;

    readonly removeLabel: (file: File) => string;

    /** Hides selected-file and empty-state presentation when the caller owns it. */
    readonly showFileList?: boolean | undefined;

    readonly validation?: FileValidationOptions | undefined;
}
