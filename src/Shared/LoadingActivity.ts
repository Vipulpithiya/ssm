interface LoadingOperation
{
    readonly label?: string;
    readonly blocking?: boolean;
}

export interface LoadingStatus
{
    readonly label: string;
    readonly blocking: boolean;
}

const RequestDelayMs = 150;
const MinimumVisibleMs = 250;
const SettleDelayMs = 80;
const active = new Set<LoadingOperation>();
const listeners = new Set<() => void>();
let status: LoadingStatus | null = null;
let shownAt = 0;
let showTimer: ReturnType<typeof setTimeout> | undefined;
let hideTimer: ReturnType<typeof setTimeout> | undefined;

function publish(next: LoadingStatus | null): void
{
    status = next;
    listeners.forEach((listener) => listener());
}

function show(): void
{
    const operations = [ ...active ];
    const blocking = operations.some((operation) => operation.blocking !== false);
    if (status === null)
    {
        shownAt = Date.now();
        const label = operations.findLast((operation) => operation.label !== undefined)?.label ?? "Loading…";
        publish({ label, blocking });
    }
    else if (status.blocking !== blocking) publish({ ...status, blocking });
}

function update(): void
{
    if (active.size === 0)
    {
        clearTimeout(showTimer);
        showTimer = undefined;
        if (status !== null && hideTimer === undefined)
        {
            // Leave time for a completed request to hand off to its next route or query.
            hideTimer = setTimeout(() =>
            {
                hideTimer = undefined;
                publish(null);
            }, Math.max(SettleDelayMs, shownAt + MinimumVisibleMs - Date.now()));
        }
        return;
    }

    clearTimeout(hideTimer);
    hideTimer = undefined;
    if (status !== null || [ ...active ].some((operation) => operation.label !== undefined))
    {
        clearTimeout(showTimer);
        showTimer = undefined;
        show();
    }
    else
    {
        showTimer ??= setTimeout(() =>
        {
            showTimer = undefined;
            show();
        }, RequestDelayMs);
    }
}

export const loadingActivity = {
    begin(options: LoadingOperation = {}): () => void
    {
        const operation = { ...options };
        active.add(operation);
        update();
        return () => { if (active.delete(operation)) update(); };
    },
    getSnapshot: (): LoadingStatus | null => status,
    subscribe(listener: () => void): () => void
    {
        listeners.add(listener);
        return () => { listeners.delete(listener); };
    },
};
