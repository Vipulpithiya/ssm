import { Image } from "antd";
import { useViewerUrl } from "#platform/shared/Files/UseViewerUrl.ts";
import type { ImageViewerProps } from "./ImageViewerProps.ts";

/** Renders one guarded image with optional Ant Design preview support. */
export function ImageViewer(props: ImageViewerProps): React.JSX.Element | null
{
    const { alt, preview = true, source, ...imageProps } = props;
    const url = useViewerUrl(source);

    return url === null ? null : <Image {...imageProps} alt={alt} preview={preview} src={url} />;
}
