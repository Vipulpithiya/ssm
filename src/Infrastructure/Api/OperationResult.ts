/** Exact customer-facing procedure text and the outcome indicated by its result fields. */
export interface OperationResult
{
    readonly message: string;
    readonly severity: "success" | "error" | "warning" | "info";
}

export function operationResult(message: string | null | undefined, type: string | null | undefined, value: number): OperationResult
{
    const normalizedType = type?.trim().toLowerCase();
    const severity = value < 1 ? (normalizedType === "warning" || normalizedType === "w" ? "warning" : "error")
        : normalizedType === "warning" || normalizedType === "w" ? "warning"
            : normalizedType === "info" || normalizedType === "i" ? "info" : "success";
    return { message: message ?? "", severity };
}

export class OperationResultError extends Error
{
    public readonly result: OperationResult;

    public constructor(result: OperationResult)
    {
        super(result.message);
        this.name = "OperationResultError";
        this.result = result;
    }
}

export function errorOperationResult(error: unknown): OperationResult
{
    return error instanceof OperationResultError ? error.result
        : { message: error instanceof Error ? error.message : "", severity: "error" };
}
