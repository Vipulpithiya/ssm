import { DeleteOutlined } from "@ant-design/icons";
import { Button, Empty, Flex, Typography } from "antd";
import { ImageViewer } from "#platform/controls/ImageViewer/ImageViewer.tsx";
import { ScrollBar } from "#platform/controls/ScrollBar/ScrollBar.tsx";
import type { FilePickerFilesProps } from "./FilePickerFilesProps.ts";

const DefaultImagePreviewSize = 64;

function fileKey(file: File): string
{
    return `${file.name}:${file.lastModified.toString()}:${file.size.toString()}:${file.type}`;
}

/** Renders controlled file rows and image previews with bounded windowing. */
export function FilePickerFiles({ disabled, items, measureElement, onRemove, picker, scrollElement, setFocusedKey, showPreviews, totalSize, virtual }: FilePickerFilesProps): React.JSX.Element | null
{
    function renderFile(file: File): React.JSX.Element
    {
        return (
            <Flex align="center" gap="small" justify="space-between">
                {showPreviews ? <ImageViewer alt={picker.previewAlt?.(file) ?? file.name} height={picker.previewSize ?? DefaultImagePreviewSize} preview={false} source={file} width={picker.previewSize ?? DefaultImagePreviewSize} /> : null}
                {picker.showFileList === false ? null : <>
                    <Typography.Text ellipsis>{file.name}</Typography.Text>
                    <Button aria-label={picker.removeLabel(file)} disabled={disabled} icon={<DeleteOutlined />} type="text" onClick={(): void =>
                    {
                        onRemove(file);
                    }} />
                </>}
            </Flex>
        );
    }

    if (virtual)
    {
        if (picker.showFileList === false && !showPreviews)
        {
            return null;
        }

        return <ScrollBar ref={scrollElement} ariaLabel={picker.inputLabel} maxHeight={480}>
            <ul style={{ height: totalSize, listStyle: "none", margin: 0, padding: 0, position: "relative" }}>
                {items.map((item) =>
                {
                    const file = picker.files[item.index];
                    if (file === undefined)
                    {
                        return null;
                    }

                    return <li key={fileKey(file)} data-index={item.index} aria-posinset={item.index + 1} aria-setsize={picker.files.length} ref={measureElement} style={{ insetInline: 0, position: "absolute", top: 0, transform: `translateY(${item.start}px)` }} onFocusCapture={(): void =>
                    {
                        setFocusedKey(fileKey(file));
                    }}>{renderFile(file)}</li>;
                })}
            </ul>
        </ScrollBar>;
    }

    return <>
        {picker.showFileList === false ? null : picker.files.length === 0
            ? <Empty description={picker.emptyDescription} image={Empty.PRESENTED_IMAGE_SIMPLE} />
            : <Flex gap="small" vertical>
                {picker.files.map((file) => <Flex key={fileKey(file)} align="center" gap="small" justify="space-between">
                    <Typography.Text ellipsis>{file.name}</Typography.Text>
                    <Button aria-label={picker.removeLabel(file)} disabled={disabled} icon={<DeleteOutlined />} type="text" onClick={(): void =>
                    {
                        onRemove(file);
                    }} />
                </Flex>)}
            </Flex>}
        {showPreviews ? <Flex gap="small" wrap>
            {picker.files.map((file) => <ImageViewer key={fileKey(file)} alt={picker.previewAlt?.(file) ?? file.name} height={picker.previewSize ?? DefaultImagePreviewSize} preview={false} source={file} width={picker.previewSize ?? DefaultImagePreviewSize} />)}
        </Flex> : null}
    </>;
}
