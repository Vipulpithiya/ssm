import { guardViewerUrl } from "./FileContracts.ts";
import { useObjectUrl } from "./UseObjectUrl.ts";

/** Resolves a guarded remote URL or a lifecycle-owned Blob URL. */
export function useViewerUrl(source: Blob | string | null): string | null
{
    const objectUrl = useObjectUrl(source instanceof Blob ? source : null);

    return typeof source === "string" ? guardViewerUrl(source) : objectUrl;
}
