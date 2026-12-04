import type { ImageProps } from "antd";

/** Configures a guarded Ant Design image viewer for URLs and Blob sources. */
export interface ImageViewerProps extends Omit<ImageProps, "alt" | "src">
{
    readonly alt: string;

    readonly source: Blob | string | null;
}
