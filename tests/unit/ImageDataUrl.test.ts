import { describe, expect, it } from "vitest";
import { toImageDataUrl } from "@/Presentation/Utils/ImageDataUrl";

describe("toImageDataUrl", () =>
{
    it("returns null for empty image content", () =>
    {
        expect(toImageDataUrl(null)).toBeNull();
        expect(toImageDataUrl("   ")).toBeNull();
    });

    it("preserves existing data URLs", () =>
    {
        const value = "data:image/webp;base64,UklGRg==";
        expect(toImageDataUrl(value)).toBe(value);
    });

    it.each([
        [ "iVBORabc", "image/png" ],
        [ "R0lGODabc", "image/gif" ],
        [ "UklGRabc", "image/webp" ],
        [ "/9j/abc", "image/jpeg" ],
    ])("detects %s as %s", (content, mediaType) =>
    {
        expect(toImageDataUrl(content)).toBe(`data:${mediaType};base64,${content}`);
    });
});
