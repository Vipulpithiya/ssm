import { CameraOutlined } from "@ant-design/icons";
import { useId, useRef, useState, type ChangeEvent } from "react";
import { Button } from "../Button/Button";
import "./ImagePicker.css";

export interface ImagePickerProps
{
    readonly label: string;
    readonly src: string | null;
    readonly placeholder?: string;
    readonly accept?: readonly string[];
    readonly maxBytes?: number;
    readonly disabled?: boolean;
    readonly error?: string;
    readonly tabIndex?: number;
    readonly onSelect: (file: File) => void;
    readonly onRemove?: () => void;
}

const DefaultTypes = [ "image/png", "image/jpeg", "image/webp" ] as const;
const DefaultMaxBytes = 2 * 1024 * 1024;

function describeTypes(types: readonly string[]): string
{
    return types.map((type) => type.replace(/^image\//u, "").replace("jpeg", "JPG").toUpperCase()).join(", ");
}

export function ImagePicker({
    label, src, placeholder, accept = DefaultTypes, maxBytes = DefaultMaxBytes, disabled, error, tabIndex, onSelect, onRemove,
}: ImagePickerProps): React.JSX.Element
{
    const input = useRef<HTMLInputElement>(null);
    const messageId = useId();
    const [ localError, setLocalError ] = useState<string | null>(null);
    const [ preview, setPreview ] = useState({ src, broken: false });
    if (preview.src !== src) setPreview({ src, broken: false });

    const types = describeTypes(accept);
    const limit = `${Math.round(maxBytes / 1024 / 1024)} MB`;
    const handleChange = (event: ChangeEvent<HTMLInputElement>): void =>
    {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (!file) return;
        if (!accept.includes(file.type))
        {
            setLocalError(`Choose a ${types} image.`);
            return;
        }
        if (file.size === 0 || file.size > maxBytes)
        {
            setLocalError(`The image must be smaller than ${limit}.`);
            return;
        }
        setLocalError(null);
        onSelect(file);
    };

    const message = localError ?? error;
    const showImage = Boolean(src) && (preview.src !== src || !preview.broken);
    return (
        <div className={`image-picker${message ? " image-picker--error" : ""}`} role="group" aria-label={label} aria-describedby={messageId}>
            {showImage
                ? <img className="image-picker__preview" src={src ?? undefined} alt={`${label} preview`} onError={() => setPreview({ src, broken: true })} />
                : <span className="image-picker__placeholder" aria-hidden="true">{(placeholder || label).charAt(0).toUpperCase()}</span>}
            <input
                ref={input}
                className="image-picker__input"
                type="file"
                accept={accept.join(",")}
                aria-label={`Choose ${label}`}
                tabIndex={-1}
                disabled={disabled}
                onChange={handleChange}
            />
            <div className="image-picker__actions">
                <Button size="small" variant="outlined" icon={<CameraOutlined aria-hidden="true" />} tabIndex={tabIndex} disabled={disabled} onClick={() => input.current?.click()}>
                    {showImage ? "Change" : "Upload"}
                </Button>
                {onRemove
                    ? <Button size="small" variant="text" color="error" tabIndex={tabIndex} disabled={disabled} onClick={() => { setLocalError(null); onRemove(); }}>Remove</Button>
                    : null}
            </div>
            <span id={messageId} className={message ? "image-picker__error" : "image-picker__hint"} role={message ? "alert" : undefined}>
                {message ?? `${types} · max ${limit}`}
            </span>
        </div>
    );
}
