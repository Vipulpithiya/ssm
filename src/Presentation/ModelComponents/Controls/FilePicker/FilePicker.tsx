import { useRef } from "react";
import { UploadOutlined } from "@ant-design/icons";
import { Button, Flex, theme } from "antd";
import { useVirtualViewport } from "#platform/shared/Virtualization/UseVirtualViewport.ts";
import { validateFiles, type FileValidationOptions } from "#platform/shared/Files/FileContracts.ts";
import { FilePickerFiles } from "./FilePickerFiles.tsx";
import type { FilePickerProps } from "./FilePickerProps.ts";

const DefaultImagePreviewSize = 64;

const EmptyFiles: readonly File[] = [];

function resolveValidation(props: FilePickerProps): FileValidationOptions | undefined
{
    if (props.kind !== "image")
    {
        return props.validation;
    }

    const suppliedMediaTypes = props.validation?.allowedMediaTypes?.filter((mediaType) => mediaType.trim().toLowerCase().startsWith("image/"));

    return {
        ...props.validation,
        allowedMediaTypes: suppliedMediaTypes === undefined || suppliedMediaTypes.length === 0 ? [ "image/*" ] : suppliedMediaTypes,
    };
}

function fileKey(file: File): string
{
    return `${file.name}:${file.lastModified.toString()}:${file.size.toString()}:${file.type}`;
}

/** Selects files or images without reading or uploading their contents. */
export function FilePicker(props: FilePickerProps): React.JSX.Element
{
    const input = useRef<HTMLInputElement>(null);
    const imageMode = props.kind === "image";
    const showPreviews = imageMode && props.preview !== false;
    const validation = resolveValidation(props);
    const disabled = props.disabled === true || props.loading === true;
    const { token } = theme.useToken();
    const { items, measureElement, scrollElement, setFocusedKey, totalSize, virtual } = useVirtualViewport(props.showFileList !== false || showPreviews ? props.files : EmptyFiles, fileKey, showPreviews ? props.previewSize ?? DefaultImagePreviewSize : 32, token.marginSM, false);

    function removeFile(file: File): void
    {
        props.onChange({ acceptedFiles: props.files.filter((candidate) => candidate !== file), issues: [] });
    }

    return (
        <Flex gap="small" vertical>
            <Button aria-label={props.inputLabel} disabled={disabled} loading={props.loading ?? false} icon={<UploadOutlined />} onClick={(): void => input.current?.click()}>
                {props.buttonLabel ?? props.inputLabel}
            </Button>
            <input
                ref={input}
                hidden
                accept={props.accept ?? (imageMode ? "image/*" : undefined)}
                aria-label={props.inputLabel}
                disabled={disabled}
                multiple={props.multiple}
                type="file"
                onChange={(event): void =>
                {
                    const files = Array.from(event.currentTarget.files ?? []);
                    event.currentTarget.value = "";
                    if (files.length > 0)
                    {
                        props.onChange(validateFiles(files, validation));
                    }
                }}
            />
            <FilePickerFiles disabled={disabled} items={items} measureElement={measureElement} onRemove={removeFile} picker={props} scrollElement={scrollElement} setFocusedKey={setFocusedKey} showPreviews={showPreviews} totalSize={totalSize} virtual={virtual} />
        </Flex>
    );
}
