import type { OperationResult } from "@/Infrastructure/Api/OperationResult";

export type PresentResult = (result: OperationResult) => Promise<void>;

let presentResult: PresentResult | undefined;

/** Split only on the first pipe. Additional pipes belong to the returned value. */
export function splitResultMessage(message: string): { readonly message: string; readonly value: string | null }
{
    const separator = message.indexOf("|");
    return separator === -1 ? { message: message.trim(), value: null }
        : { message: message.slice(0, separator).trim(), value: message.slice(separator + 1).trim() || null };
}

export function registerOperationResultPresenter(present: PresentResult): () => void
{
    presentResult = present;
    return () => { if (presentResult === present) presentResult = undefined; };
}

export async function showOperationResult(result: OperationResult): Promise<void>
{
    if (result.message.trim()) await presentResult?.(result);
}
