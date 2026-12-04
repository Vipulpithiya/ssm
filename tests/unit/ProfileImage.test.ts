import { describe, expect, it } from "vitest";
import { encodeProfilePicture, getProfilePictureUrl } from "@/Presentation/Utils/ProfileImage";

describe("profile picture contract", () =>
{
    it("previews supported HTTPS image URLs and API base64 values safely", () =>
    {
        expect(getProfilePictureUrl("https://cdn.example.org/avatar.webp")).toBe("https://cdn.example.org/avatar.webp");
        expect(getProfilePictureUrl("data:image/webp;base64,UklGRnRlc3Q="))
            .toBe("data:image/webp;base64,UklGRnRlc3Q=");
        expect(getProfilePictureUrl("iVBORw0KGgoAAAANSUhEUg=="))
            .toBe("data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==");
        expect(getProfilePictureUrl("javascript:alert(1)")).toBeNull();
        expect(getProfilePictureUrl("blob:temp-avatar")).toBeNull();
    });

    it("rejects unsupported files before attempting to decode them", async () =>
    {
        await expect(encodeProfilePicture(new File([ "not an image" ], "text.txt", { type: "text/plain" })))
            .rejects.toThrow("Choose a PNG, JPEG or WebP image.");
    });

    it("blocks empty and oversized photos", async () =>
    {
        await expect(encodeProfilePicture(new File([], "empty.png", { type: "image/png" })))
            .rejects.toThrow("The picture must be smaller than 2 MB.");
        const oversized = new File([ new Uint8Array(2 * 1024 * 1024 + 1) ], "large.png", { type: "image/png" });
        await expect(encodeProfilePicture(oversized)).rejects.toThrow("The picture must be smaller than 2 MB.");
    });
});
