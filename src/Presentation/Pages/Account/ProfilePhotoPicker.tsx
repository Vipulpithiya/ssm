import { CameraOutlined, DeleteOutlined, EyeOutlined } from "@ant-design/icons";
import { Image } from "antd";
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { Button } from "@/Presentation/ModelComponents/Button/Button";
import { getProfilePictureUrl, validateProfilePictureFile } from "@/Presentation/Utils/ProfileImage";

interface ProfilePhotoPickerProps
{
    readonly value: string;
    readonly displayName: string;
    readonly disabled: boolean;
    readonly localPreview: string | null;
    readonly onFileSelect: (file: File, previewUrl: string) => void;
    readonly onRemove: () => void;
    readonly registerReset: (reset: () => void) => void;
}

/** Shows the profile picture with only the actions to upload, view and remove it. */
export function ProfilePhotoPicker({
    value,
    displayName,
    disabled,
    localPreview,
    onFileSelect,
    onRemove,
    registerReset,
}: ProfilePhotoPickerProps): React.JSX.Element
{
    const picker = useRef<HTMLInputElement>(null);
    const [ error, setError ] = useState<string | null>(null);
    const [ failedSrc, setFailedSrc ] = useState<string | null>(null);
    const [ viewing, setViewing ] = useState(false);
    const preview = localPreview ?? getProfilePictureUrl(value);
    const hasPicture = preview !== null && preview !== failedSrc;

    const reset = useCallback((): void =>
    {
        setError(null);
        setFailedSrc(null);
        if (picker.current) picker.current.value = "";
    }, []);
    useEffect(() => { registerReset(reset); }, [ registerReset, reset ]);

    const select = (event: ChangeEvent<HTMLInputElement>): void =>
    {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (!file) return;

        setError(null);
        try
        {
            validateProfilePictureFile(file);
        }
        catch (cause)
        {
            setError(cause instanceof Error ? cause.message : "The picture could not be prepared.");
            return;
        }

        const localUrl = URL.createObjectURL(file);
        onFileSelect(file, localUrl);
    };

    return (
        <div className="account-profile-picker">
            {hasPicture ? (
                <Image
                    rootClassName="account-profile-picker__frame"
                    className="account-profile-picker__avatar"
                    alt="Profile preview"
                    src={preview}
                    preview={{ open: viewing, onOpenChange: setViewing }}
                    onError={(): void => setFailedSrc(preview)}
                />
            ) : (
                <span className="account-profile-picker__avatar account-profile-picker__avatar--placeholder" aria-hidden="true">
                    {displayName.trim().charAt(0).toUpperCase() || "?"}
                </span>
            )}
            <input
                ref={picker}
                className="account-profile-picker__file-input"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                aria-label="Choose profile picture"
                tabIndex={-1}
                disabled={disabled}
                onChange={select}
            />
            <div className="account-profile-picker__actions">
                <Button variant="outlined" icon={<CameraOutlined aria-hidden="true" />} disabled={disabled}
                    onClick={(): void => picker.current?.click()}>
                    {hasPicture ? "Change photo" : "Upload photo"}
                </Button>
                {hasPicture ? <Button variant="outlined" color="secondary" ariaLabel="View photo" icon={<EyeOutlined aria-hidden="true" />}
                    onClick={(): void => setViewing(true)}>View</Button> : null}
                {value || localPreview ? <Button variant="text" color="error" ariaLabel="Remove photo" title="Remove photo"
                    icon={<DeleteOutlined aria-hidden="true" />} disabled={disabled} onClick={onRemove} /> : null}
            </div>
            {error ? <span className="account-profile-picker__error" role="alert">{error}</span> : null}
        </div>
    );
}
