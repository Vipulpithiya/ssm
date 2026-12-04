import { getFileViewUrl } from "@/Infrastructure/File/FileService";

/** Profile/Update accepts a picture value (file name/GUID, URL, or data URL). */
export const ProfilePictureMaxLength = 512;
export const ProfilePictureMaxFileBytes = 2 * 1024 * 1024;

const AcceptedTypes = new Set([ "image/png", "image/jpeg", "image/webp" ]);

/**
 * Validates selected picture before upload.
 */
export function validateProfilePictureFile(file: File): void
{
    if (!AcceptedTypes.has(file.type))
    {
        throw new Error("Choose a PNG, JPEG or WebP image.");
    }
    if (file.size === 0 || file.size > ProfilePictureMaxFileBytes)
    {
        throw new Error("The picture must be smaller than 2 MB.");
    }
}

/** Legacy encode function for backwards compatibility with tests. */
export async function encodeProfilePicture(file: File): Promise<string>
{
    validateProfilePictureFile(file);
    return new Promise((resolve, reject) =>
    {
        const reader = new FileReader();
        reader.onload = (): void =>
        {
            if (typeof reader.result === "string") resolve(reader.result);
            else reject(new Error("Unable to preview the selected picture."));
        };
        reader.onerror = (): void => reject(new Error("Unable to preview the selected picture."));
        reader.readAsDataURL(file);
    });
}

/** The API may return a complete data URL, an external URL, or a file GUID/name from UTCLSDMAPI storage. */
export function getProfilePictureUrl(value: string): string | null
{
    const picture = value.trim();
    if (!picture || picture === "00000000-0000-0000-0000-000000000000" || picture === "-" || picture.toLowerCase() === "none") return null;

    if (/^https?:\/\/[^\s]+$/iu.test(picture))
    {
        return picture;
    }
    if (/^data:image\/(?:png|jpeg|webp);base64,[a-z\d+/=]+$/iu.test(picture))
    {
        return picture;
    }

    const base64 = picture.replace(/\s+/gu, "");
    if (/^[a-z\d+/]+={0,2}$/iu.test(base64) && base64.length >= 16)
    {
        if (base64.startsWith("iVBOR")) return `data:image/png;base64,${base64}`;
        if (base64.startsWith("UklGR")) return `data:image/webp;base64,${base64}`;
        if (base64.startsWith("/9j/")) return `data:image/jpeg;base64,${base64}`;
    }

    // Direct File View path (e.g. /api/File/View/{fileName} or api/File/View/{fileName})
    if (/^\/?(?:UTCLSDMAPI\/)?api\/File\/View\/[a-zA-Z0-9_.-]+/iu.test(picture))
    {
        return getFileViewUrl(picture);
    }

    // Standard filename or GUID (e.g. 35283ee9-34ea-49fd-a244-16217a691c1d.png or 35283ee9-34ea-49fd-a244-16217a691c1d)
    if (/^[a-zA-Z0-9_.-]+$/u.test(picture) && !/^javascript:/iu.test(picture) && !/^blob:/iu.test(picture))
    {
        return getFileViewUrl(picture);
    }

    return null;
}
