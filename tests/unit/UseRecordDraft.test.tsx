import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useRecordDraft } from "@/Presentation/Pages/Shared/UseRecordDraft";
import { useFormStatus } from "@/Presentation/Pages/Shared/UseFormStatus";

it("shows the next record's defaults immediately and ignores updates from the previous record", () =>
{
    const first = { name: "First record" };
    const second = { name: "Second record" };
    const { result, rerender } = renderHook((source: typeof first) => useRecordDraft(source, source), { initialProps: first });
    const updateFirst = result.current[1];
    act(() => updateFirst({ name: "First draft" }));
    expect(result.current[0].name).toBe("First draft");

    rerender(second);
    expect(result.current[0].name).toBe("Second record");
    act(() => result.current[1]({ name: "Second draft" }));
    act(() => updateFirst({ name: "Late first update" }));
    expect(result.current[0].name).toBe("Second draft");
});

it("reports confirmed saves for the current record, including after reverting an edit", () =>
{
    const initial = { recordId: 1, draft: "Loaded", changed: false };
    const { result, rerender } = renderHook(
        ({ recordId, draft, changed }) => useFormStatus(recordId, draft, changed),
        { initialProps: initial },
    );
    expect(result.current.status).toBe("Unchanged");

    rerender({ ...initial, draft: "Edited", changed: true });
    expect(result.current.status).toBe("Modified");
    const confirmFirstRecord = result.current.markSaved;
    act(confirmFirstRecord);
    expect(result.current.status).toBe("Saved");

    rerender({ ...initial, draft: "Another edit", changed: true });
    expect(result.current.status).toBe("Modified");
    rerender({ ...initial, draft: "Edited" });
    expect(result.current.status).toBe("Saved");

    rerender({ ...initial, recordId: 2 });
    expect(result.current.status).toBe("Unchanged");
    act(result.current.markSaved);
    act(confirmFirstRecord);
    expect(result.current.status).toBe("Saved");
});
