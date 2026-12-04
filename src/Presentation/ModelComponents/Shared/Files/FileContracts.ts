/** Stable client-side file validation outcomes. */
export const FileValidationIssueCodes = {
    Extension: "extension",
    MediaType: "mediaType",
    Size: "size",
    TooManyFiles: "tooManyFiles",
} as const;

/** Represents one client-side file validation outcome. */
export type FileValidationIssueCode = typeof FileValidationIssueCodes[keyof typeof FileValidationIssueCodes];

/** Configures advisory client-side file limits. */
export interface FileValidationOptions
{
    readonly allowedExtensions?: readonly string[];

    readonly allowedMediaTypes?: readonly string[];

    readonly maximumFileCount?: number;

    readonly maximumFileSizeBytes?: number;
}

/** Describes one rejected browser file without reading its contents. */
export interface FileValidationIssue
{
    readonly code: FileValidationIssueCode;

    readonly file: File;
}

/** Separates accepted files from advisory validation issues. */
export interface FileValidationResult
{
    readonly acceptedFiles: readonly File[];

    readonly issues: readonly FileValidationIssue[];
}

function normalizedExtensions(extensions: readonly string[] | undefined): ReadonlySet<string> | null
{
    if (extensions === undefined || extensions.length === 0)
    {
        return null;
    }
    const result = new Set<string>();
    for (const extension of extensions)
    {
        const normalized = extension.trim().replace(/^\./u, "").toLowerCase();
        if (normalized.length > 0)
        {
            result.add(normalized);
        }
    }

    return result;
}

function positiveInteger(value: number | undefined, fallback: number): number
{
    return value === undefined || !Number.isFinite(value) ? fallback : Math.max(1, Math.trunc(value));
}

function fileExtension(fileName: string): string
{
    const dotIndex = fileName.lastIndexOf(".");

    return dotIndex < 0 ? "" : fileName.slice(dotIndex + 1).toLowerCase();
}

function mediaTypeAllowed(mediaType: string, allowedMediaTypes: ReadonlySet<string>): boolean
{
    if (allowedMediaTypes.has(mediaType))
    {
        return true;
    }
    const separatorIndex = mediaType.indexOf("/");

    return separatorIndex > 0 && allowedMediaTypes.has(`${mediaType.slice(0, separatorIndex)}/*`);
}

/** Validates metadata only; the server remains authoritative for file safety. */
export function validateFiles(files: readonly File[], options: FileValidationOptions = {}): FileValidationResult
{
    const allowedExtensions = normalizedExtensions(options.allowedExtensions);
    const allowedMediaTypes = options.allowedMediaTypes === undefined ? null : new Set(options.allowedMediaTypes.map((mediaType) => mediaType.trim().toLowerCase()));
    const maximumFileCount = positiveInteger(options.maximumFileCount, Math.max(1, files.length));
    const maximumFileSizeBytes = positiveInteger(options.maximumFileSizeBytes, Number.MAX_SAFE_INTEGER);
    const acceptedFiles: File[] = [];
    const issues: FileValidationIssue[] = [];
    for (let index = 0; index < files.length; index += 1)
    {
        const file = files[index];
        if (file === undefined)
        {
            continue;
        }
        let code: FileValidationIssueCode | null = null;
        if (index >= maximumFileCount)
        {
            code = FileValidationIssueCodes.TooManyFiles;
        }
        else if (file.size > maximumFileSizeBytes)
        {
            code = FileValidationIssueCodes.Size;
        }
        else if (allowedExtensions !== null && !allowedExtensions.has(fileExtension(file.name)))
        {
            code = FileValidationIssueCodes.Extension;
        }
        else if (allowedMediaTypes !== null && !mediaTypeAllowed(file.type.toLowerCase(), allowedMediaTypes))
        {
            code = FileValidationIssueCodes.MediaType;
        }
        if (code === null)
        {
            acceptedFiles.push(file);
        }
        else
        {
            issues.push({ code, file });
        }
    }

    return { acceptedFiles, issues };
}

/** Guards same-origin, HTTP(S) and blob viewer URLs. */
export function guardViewerUrl(value: string): string | null
{
    if (value.includes("\\") || value.includes("\r") || value.includes("\n"))
    {
        return null;
    }
    if (value.startsWith("/") && !value.startsWith("//"))
    {
        return value;
    }
    try
    {
        const url = new URL(value);

        return url.protocol === "http:" || url.protocol === "https:" || url.protocol === "blob:" ? url.href : null;
    }
    catch
    {
        return null;
    }
}
