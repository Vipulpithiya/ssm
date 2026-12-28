import { beforeEach, expect, test } from "vitest";
import { rememberedLoginStorage } from "@/Infrastructure/Authentication/RememberedLoginStorage";

beforeEach(() => localStorage.clear());

test("remembers and forgets only the login identifier", () =>
{
    expect(rememberedLoginStorage.get()).toBe("");
    rememberedLoginStorage.set("fixture-user");
    expect(rememberedLoginStorage.get()).toBe("fixture-user");
    expect(localStorage).toHaveLength(1);
    rememberedLoginStorage.set(null);
    expect(localStorage).toHaveLength(0);
});
