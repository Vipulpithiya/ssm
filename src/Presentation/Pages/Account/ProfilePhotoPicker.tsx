import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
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

function CameraIcon(): React.JSX.Element
{
    return (
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z" />
            <path d="M9 2 7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9Zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5Z" />
        </svg>
    );
}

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
    const preview = localPreview ?? getProfilePictureUrl(value);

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
            <div className="account-profile-picker__avatar-wrapper">
                {preview && preview !== failedSrc ? (
                    <img
                        className="account-profile-picker__avatar"
                        alt="Profile preview"
                        src={preview}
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
                    disabled={disabled}
                    onChange={select}
                />
                <button
                    type="button"
                    className="account-profile-picker__camera-btn"
                    title="Upload photo"
                    aria-label="Upload photo"
                    disabled={disabled}
                    onClick={(): void => picker.current?.click()}
                >
                    <CameraIcon />
                </button>
            </div>
            <span className="account-profile-picker__subtext">
                {"JPG, PNG (Max 2 MB)"}
            </span>
            {value || localPreview ? (
                <button
                    type="button"
                    className="account-profile-picker__remove-btn"
                    disabled={disabled}
                    onClick={onRemove}
                >
                    {"Remove photo"}
                </button>
            ) : null}
            {error ? <span className="account-profile-picker__error" role="alert">{error}</span> : null}
        </div>
    );
}
