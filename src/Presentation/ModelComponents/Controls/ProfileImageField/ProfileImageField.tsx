import { DeleteOutlined, PictureOutlined, UploadOutlined } from "@ant-design/icons";
import { Alert, Avatar, Button, Flex, Upload } from "antd";
import { MediaTypeConstants } from "@citl/platform-core";
import { ImageViewer } from "#platform/controls/ImageViewer/ImageViewer.tsx";
import { validateFiles } from "#platform/shared/Files/FileContracts.ts";
import type { ProfileImageFieldProps } from "./ProfileImageFieldProps.ts";

const MaximumFileSizeBytes = 5 * 1024 * 1024;
const AllowedExtensions = [ "jpg", "jpeg", "png", "webp" ] as const;
const AllowedMediaTypes = [ MediaTypeConstants.ImageJpeg, MediaTypeConstants.ImagePng, MediaTypeConstants.ImageWebp ] as const;

/** Renders a circular preview with compact upload and removal controls. */
export function ProfileImageField(props: ProfileImageFieldProps): React.JSX.Element
{
    const source = props.files[0] ?? (props.fileId === null ? null : props.image);
    const hasImage = props.files.length > 0 || props.fileId !== null;

    return (
        <Flex align="center" gap="small" vertical>
            <div style={{ borderRadius: "50%", height: 96, overflow: "hidden", width: 96 }}>
                {props.isLoading && props.files.length === 0
                    ? <Avatar icon={<PictureOutlined />} shape="circle" size={96} />
                    : source === null
                        ? <Avatar icon={<PictureOutlined />} shape="circle" size={96} />
                        : <ImageViewer alt={props.subject} height={96} preview source={source} styles={{ image: { objectFit: "cover" } }} width={96} />}
            </div>
            <Flex gap="small">
                <Upload
                    accept=".jpg,.jpeg,.png,.webp"
                    beforeUpload={(file): false =>
                    {
                        props.onFilesChange(validateFiles([ file ], {
                            allowedExtensions: AllowedExtensions,
                            allowedMediaTypes: AllowedMediaTypes,
                            maximumFileCount: 1,
                            maximumFileSizeBytes: MaximumFileSizeBytes,
                        }));

                        return false;
                    }}
                    disabled={props.disabled}
                    fileList={[]}
                    maxCount={1}
                    showUploadList={false}
                >
                    <Button aria-label={`Choose ${props.subject}`} disabled={props.disabled} icon={<UploadOutlined />} shape="circle" size="small" type="primary" />
                </Upload>
                <Button
                    aria-label={props.files.length > 0 ? `Discard selected ${props.subject}` : `Remove current ${props.subject}`}
                    danger
                    disabled={props.disabled || !hasImage}
                    icon={<DeleteOutlined />}
                    shape="circle"
                    size="small"
                    onClick={(): void =>
                    {
                        if (props.files.length > 0)
                        {
                            props.onFilesChange({ acceptedFiles: [], issues: [] });
                        }
                        else
                        {
                            props.onRemoveCurrent();
                        }
                    }}
                />
            </Flex>
            {props.validationMessage === null ? null : <Alert showIcon title={props.validationMessage} type="error" />}
        </Flex>
    );
}
