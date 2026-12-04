import { apiClient } from "@/Infrastructure/Api/Index";
import { ApiConfiguration } from "@/Infrastructure/Api/ApiConfiguration";

export interface UploadedFileMetadata
{
    readonly File_ID: string;
    readonly File_Name: string;
    readonly File_Extension: string;
    readonly File_Content_Type: string;
    readonly File_Size: number;
    readonly File_Path: string;
}

export interface FileUploadRecord
{
    readonly File_GUID?: string | null;
    readonly Saved_File_Name?: string | null;
    readonly File_Name?: string | null;
    readonly File_Extension?: string | null;
    readonly File_Content_Type?: string | null;
    readonly File_Size?: number | null;
    readonly File_Url?: string | null;
    readonly Download_Url?: string | null;
}

export interface FileUploadEnvelope
{
    readonly tables?: Record<string, readonly FileUploadRecord[] | undefined>;
    readonly outputParameters?: Record<string, unknown>;
    readonly success?: boolean;
    readonly message?: string | null;
    readonly errors?: readonly { readonly message?: string | null }[];
}

export const AllowedImageTypes = new Set([ "image/jpeg", "image/png", "image/webp" ]);
export const MaxImageSizeBytes = 2 * 1024 * 1024; // 2 MB

/**
 * Generates the direct URL to stream and view an uploaded file inline.
 * Consumes the public GET /api/File/View/{fileName} endpoint.
 */
export function getFileViewUrl(fileName: string): string
{
    const trimmed = fileName.trim();
    if (!trimmed) return "";
    if (/^https?:\/\//iu.test(trimmed)) return trimmed;
    const base = ApiConfiguration.baseUrl.replace(/\/+$/u, "");
    if (trimmed.startsWith(`${base}/api/File/View/`)) return trimmed;
    if (trimmed.startsWith("/api/File/View/")) return `${base}${trimmed}`;
    if (trimmed.startsWith("api/File/View/")) return `${base}/${trimmed}`;
    return `${base}/api/File/View/${encodeURIComponent(trimmed)}`;
}

export const fileService = {
    /**
     * Uploads an image to UTCLSDMAPI via multipart/form-data.
     * Allowed: jpg, jpeg, png, webp. Max: 2 MB.
     * Returns the full file metadata required by Profile/Update (File_ID, File_Name, File_Extension, etc.).
     */
    async uploadImage(file: File, signal?: AbortSignal): Promise<UploadedFileMetadata>
    {
        if (!AllowedImageTypes.has(file.type))
        {
            throw new Error("Choose a PNG, JPEG or WebP image.");
        }
        if (file.size === 0 || file.size > MaxImageSizeBytes)
        {
            throw new Error("The picture must be smaller than 2 MB.");
        }

        const formData = new FormData();
        formData.append("file", file, file.name);

        // Omit Content-Type so Axios/browser computes multipart/form-data with the boundary.
        const response = await apiClient.post<FileUploadEnvelope>("/api/File/Image/Upload", formData, {
            signal,
        });

        const data = response.data;
        const allRows = data.tables ? Object.values(data.tables).flatMap((rows) => rows ?? []) : [];
        const record = allRows[0];
        const rawGuid = record?.File_GUID
            || (typeof data.outputParameters?.File_GUID === "string" ? data.outputParameters.File_GUID : null)
            || record?.Saved_File_Name
            || (typeof data.outputParameters?.Saved_File_Name === "string" ? data.outputParameters.Saved_File_Name : null)
            || record?.File_Name;

        if (!rawGuid || typeof rawGuid !== "string" || !rawGuid.trim())
        {
            throw new Error(data.message || "Failed to retrieve the File_GUID from UTCLSDMAPI.");
        }

        // Safely extract pure 36-character GUID even if filename/path was returned
        const guidMatch = rawGuid.trim().match(/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/u);
        const cleanGuid = guidMatch ? guidMatch[0].toLowerCase() : rawGuid.trim();
        const extension = (record?.File_Extension
            || (file.name.includes(".") ? file.name.split(".").pop() : "")
            || "png").toLowerCase().slice(0, 5);

        const path = record?.Saved_File_Name
            || (typeof data.outputParameters?.Saved_File_Name === "string" ? data.outputParameters.Saved_File_Name : null)
            || (cleanGuid.endsWith(`.${extension}`) ? cleanGuid : `${cleanGuid}.${extension}`);

        return {
            File_ID: cleanGuid,
            File_Name: (record?.File_Name || file.name).slice(0, 254),
            File_Extension: extension,
            File_Content_Type: (record?.File_Content_Type || file.type || "image/jpeg").slice(0, 100),
            File_Size: typeof record?.File_Size === "number" ? Math.round(record.File_Size) : Math.round(file.size),
            File_Path: path.slice(0, 60),
        };
    },

    getFileViewUrl,
};
