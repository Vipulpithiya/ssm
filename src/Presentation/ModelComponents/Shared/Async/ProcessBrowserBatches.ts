const RowsPerBatch = 100;
// ponytail: A batch or formatter can exceed the budget; lower RowsPerBatch or use server processing for wider datasets.
const WorkBudgetMilliseconds = 4;

/** Processes bounded array slices while yielding browser tasks and releasing canceled work. */
export function processBrowserBatchesAsync(count: number, processBatch: (start: number, end: number) => void, signal: AbortSignal): Promise<void>
{
    return new Promise<void>((resolve, reject): void =>
    {
        const channel = new MessageChannel();
        let start = 0;
        let finished = false;
        const cleanup = (): void =>
        {
            finished = true;
            channel.port1.close();
            channel.port2.close();
        };
        const abort = (): void =>
        {
            cleanup();
            const reason: unknown = signal.reason;
            reject(reason instanceof Error ? reason : new DOMException("Batch processing was canceled.", "AbortError"));
        };
        const finish = (): void =>
        {
            signal.removeEventListener("abort", abort);
            cleanup();
        };
        const runBatch = (): void =>
        {
            if (finished)
            {
                return;
            }
            try
            {
                signal.throwIfAborted();
                const deadline = performance.now() + WorkBudgetMilliseconds;
                if (count === 0)
                {
                    processBatch(0, 0);
                }
                while (start < count && performance.now() < deadline)
                {
                    const end = Math.min(count, start + RowsPerBatch);
                    processBatch(start, end);
                    start = end;
                    signal.throwIfAborted();
                }
                if (start < count)
                {
                    channel.port2.postMessage(null);
                }
                else
                {
                    finish();
                    resolve();
                }
            }
            catch (error)
            {
                finish();
                reject(error instanceof Error ? error : new Error("Browser batch processing failed.", { cause: error }));
            }
        };
        signal.addEventListener("abort", abort, { once: true });
        channel.port1.addEventListener("message", runBatch);
        channel.port1.start();
        runBatch();
    });
}
