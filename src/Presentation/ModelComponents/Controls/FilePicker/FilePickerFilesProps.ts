import type { VirtualViewportResult } from "#platform/shared/Virtualization/UseVirtualViewport.ts";
import type { FilePickerProps } from "./FilePickerProps.ts";

/** Defines the controlled selected-file presentation and its viewport. */
export interface FilePickerFilesProps
{
    /** Gets the caller-owned files, labels and preview options. */
    readonly picker: FilePickerProps;

    /** Gets the immutable measured record window. */
    readonly items: VirtualViewportResult["items"];

    /** Indicates whether the selected-file window is active. */
    readonly virtual: boolean;

    /** Gets the measured scrolling content extent. */
    readonly totalSize: number;

    /** Owns the scrolling element without reading it during rendering. */
    readonly scrollElement: VirtualViewportResult["scrollElement"];

    /** Measures the selected file's mounted element. */
    readonly measureElement: VirtualViewportResult["measureElement"];

    /** Retains the focused file and its adjacent keyboard destinations. */
    readonly setFocusedKey: VirtualViewportResult["setFocusedKey"];

    /** Indicates whether file removal is currently unavailable. */
    readonly disabled: boolean;

    /** Indicates whether selected image previews should be rendered. */
    readonly showPreviews: boolean;

    /** Requests removal through the parent selection handler. */
    readonly onRemove: (file: File) => void;
}
