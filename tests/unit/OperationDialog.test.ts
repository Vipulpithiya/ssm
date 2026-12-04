import { describe, expect, it } from "vitest";
import { errorOperationResult, operationResult, OperationResultError } from "@/Infrastructure/Api/OperationResult";
import { splitResultMessage } from "@/Presentation/ModelComponents/OperationDialog/OperationResultPresenter";

describe("database operation result display", () =>
{
    it.each([
        [ "Record saved|ABC123", "Record saved", "ABC123" ],
        [ "One|Two|Three", "One", "Two|Three" ],
        [ "Saved", "Saved", null ],
        [ "Saved|", "Saved", null ],
        [ "  Saved  |  ABC123  ", "Saved", "ABC123" ],
        [ "<script>alert(1)</script>|<b>ABC</b>", "<script>alert(1)</script>", "<b>ABC</b>" ],
    ])("splits the first pipe without interpreting text: %s", (raw, message, value) =>
    {
        expect(splitResultMessage(raw)).toEqual({ message, value });
    });

    it("uses stored-procedure value for business success and failure, and type for warning", () =>
    {
        expect(operationResult("Saved|A", "S", 1)).toEqual({ message: "Saved|A", severity: "success" });
        expect(operationResult("Try again|A", "W", 0)).toEqual({ message: "Try again|A", severity: "warning" });
        expect(operationResult("Rejected|A", "S", 0)).toEqual({ message: "Rejected|A", severity: "error" });
        expect(errorOperationResult(new OperationResultError(operationResult("Rejected|A", "E", 0))))
            .toEqual({ message: "Rejected|A", severity: "error" });
    });
});
