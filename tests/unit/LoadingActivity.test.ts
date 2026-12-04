import { expect, it, vi } from "vitest";
import { loadingActivity } from "@/Shared/LoadingActivity";

it("skips brief requests and keeps one loading state across a handoff", () =>
{
    vi.useFakeTimers();
    try
    {
        const finishQuick = loadingActivity.begin();
        vi.advanceTimersByTime(60);
        finishQuick();
        vi.advanceTimersByTime(200);
        expect(loadingActivity.getSnapshot()).toBeNull();

        const finishPage = loadingActivity.begin({ label: "Loading data grid…" });
        const visible = loadingActivity.getSnapshot();
        expect(visible).toEqual({ label: "Loading data grid…", blocking: true });
        finishPage();
        vi.advanceTimersByTime(100);

        const finishRequest = loadingActivity.begin();
        const finishBackground = loadingActivity.begin({ blocking: false });
        vi.advanceTimersByTime(300);
        expect(loadingActivity.getSnapshot()).toBe(visible);
        finishRequest();
        expect(loadingActivity.getSnapshot()).toEqual({ label: "Loading data grid…", blocking: false });

        finishBackground();
        vi.advanceTimersByTime(100);
        expect(loadingActivity.getSnapshot()).toBeNull();
    }
    finally { vi.useRealTimers(); }
});
