import { expect, it } from "vitest";
import { mobileText } from "@/Domain/Validation/CommonRules";

it("preserves existing formatted mobile numbers and enforces the API limit", () => {
    expect(mobileText("+91 12345-67890")).toBeUndefined();
    expect(mobileText("123-456-789")).toBeDefined();
    expect(mobileText("12345678901234567")).toBeDefined();
    expect(mobileText("1234567890a")).toBeDefined();
});
