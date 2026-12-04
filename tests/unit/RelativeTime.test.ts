import { describe, expect, it } from "vitest";
import { formatRecentTime } from "@/Presentation/Utils/RelativeTime";

describe("recent menu time labels", () =>
{
    it("respects the original timestamp's offset and shows browser-clock relative time", () =>
    {
        const now = Date.parse("2026-10-08T16:05:00Z");
        expect(formatRecentTime("2026-10-08T12:00:00-04:00", now)).toBe("5 mins ago");
        expect(formatRecentTime("2026-10-08T16:04:30Z", now)).toBe("just now");
        expect(formatRecentTime("2026-10-08T14:05:00Z", now)).toBe("2 hours ago");
        expect(formatRecentTime("invalid", now)).toBe("invalid");
    });
});
