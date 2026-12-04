import { useEffect, useRef, useState } from "react";
import type { DataGridSearchState } from "#platform/controls/DataGrid/Contracts/DataGridQuery.ts";
import type { DataGridSearchDocument } from "./DataGridSearchIndex.ts";
import type { DataGridSearchWorkerRequest, DataGridSearchWorkerResponse } from "./DataGridSearchWorkerContracts.ts";
import { processBrowserBatchesAsync } from "#platform/shared/Async/ProcessBrowserBatches.ts";
import { useBrowserReady } from "#platform/shared/Async/UseBrowserReady.ts";

interface WorkerInitializationFailure
{
    readonly documents: readonly DataGridSearchDocument[];

    readonly error: unknown;
}

/** Reports the latest non-stale local worker search result. */
export interface DataGridWorkerSearchResult
{
    readonly indexes: Uint32Array | null;

    readonly searching: boolean;

    readonly supported: boolean;
}

function searchIdentity(search: DataGridSearchState): string
{
    if (search.mode === "global")
    {
        return `global\0${search.globalQuery}`;
    }
    const keys = Object.keys(search.columnQueries).toSorted();
    let result = "column";
    for (const key of keys)
    {
        result += `\0${key}\0${search.columnQueries[key] ?? ""}`;
    }

    return result;
}

/** Runs large client searches off the main browser thread and discards stale results. */
export function useDataGridWorkerSearch(documents: readonly DataGridSearchDocument[], search: DataGridSearchState, enabled: boolean): DataGridWorkerSearchResult
{
    const [ result, setResult ] = useState<{ readonly indexes: Uint32Array; readonly searchKey: string; readonly documents: readonly DataGridSearchDocument[] } | null>(null);
    const [ initializationFailure, setInitializationFailure ] = useState<WorkerInitializationFailure | null>(null);
    const supported = useBrowserReady() && typeof Worker !== "undefined";
    const workerRef = useRef<{ readonly worker: Worker; readonly documents: readonly DataGridSearchDocument[] } | null>(null);
    const requestIdRef = useRef(0);
    const currentSearchKey = searchIdentity(search);
    const searchKeyRef = useRef(currentSearchKey);
    useEffect((): void =>
    {
        searchKeyRef.current = currentSearchKey;
    }, [ currentSearchKey ]);
    useEffect((): (() => void) | undefined =>
    {
        if (!enabled || !supported)
        {
            return undefined;
        }
        const worker = new Worker(new URL("./DataGridSearchWorker.ts", import.meta.url), { type: "module" });
        workerRef.current = { worker, documents };
        const controller = new AbortController();
        const handleError = (event: ErrorEvent): void =>
        {
            event.preventDefault();
            controller.abort();
            setInitializationFailure({ documents, error: new Error("The grid search could not be completed. Reload to try again.") });
        };
        const handleMessage = (event: MessageEvent<DataGridSearchWorkerResponse>): void =>
        {
            if (event.data.type === "result" && event.data.requestId === requestIdRef.current)
            {
                setResult({ indexes: event.data.indexes, searchKey: searchKeyRef.current, documents });
            }
        };
        worker.addEventListener("message", handleMessage);
        worker.addEventListener("error", handleError);
        processBrowserBatchesAsync(documents.length, (start, end): void =>
        {
            const request: DataGridSearchWorkerRequest = { documents: documents.slice(start, end), append: start > 0, complete: end === documents.length, type: "initialize" };
            worker.postMessage(request, []);
        }, controller.signal).catch((error: unknown): void =>
        {
            if (!controller.signal.aborted)
            {
                setInitializationFailure({ documents, error });
            }
        });

        return (): void =>
        {
            controller.abort();
            worker.removeEventListener("message", handleMessage);
            worker.removeEventListener("error", handleError);
            worker.terminate();
            workerRef.current = null;
        };
    }, [ documents, enabled, supported ]);
    useEffect((): void =>
    {
        const worker = workerRef.current;
        if (!enabled || !supported || worker === null || worker.documents !== documents)
        {
            return;
        }
        requestIdRef.current += 1;
        const request: DataGridSearchWorkerRequest = { requestId: requestIdRef.current, search, type: "search" };
        worker.worker.postMessage(request, []);
    }, [ documents, enabled, search, supported ]);
    const currentResult = enabled && supported && result?.documents === documents && result.searchKey === currentSearchKey ? result : null;
    if (result !== currentResult)
    {
        setResult(currentResult);
    }
    if (initializationFailure !== null && initializationFailure.documents !== documents)
    {
        setInitializationFailure(null);
    }
    const indexes = currentResult?.indexes ?? null;
    if (enabled && initializationFailure?.documents === documents)
    {
        throw initializationFailure.error;
    }

    return { indexes, searching: enabled && supported && indexes === null, supported };
}
