import { findDataGridMatchIndexes } from "./DataGridWorkerSearch.ts";
import type { DataGridSearchDocument } from "./DataGridSearchIndex.ts";
import type { DataGridSearchWorkerRequest, DataGridSearchWorkerResponse } from "./DataGridSearchWorkerContracts.ts";

let documents: DataGridSearchDocument[] = [];
let ready = false;
let pendingSearch: Extract<DataGridSearchWorkerRequest, { readonly type: "search" }> | null = null;

function search(request: Extract<DataGridSearchWorkerRequest, { readonly type: "search" }>): void
{
    const indexes = findDataGridMatchIndexes(documents, request.search);
    const response: DataGridSearchWorkerResponse = { indexes, requestId: request.requestId, type: "result" };
    globalThis.postMessage(response, { transfer: [ indexes.buffer ] });
}

globalThis.addEventListener("message", (event: MessageEvent<DataGridSearchWorkerRequest>): void =>
{
    if (event.data.type === "initialize")
    {
        if (event.data.append !== true)
        {
            documents = [];
            ready = false;
        }
        for (const document of event.data.documents)
        {
            documents.push(document);
        }
        ready = event.data.complete !== false;
        if (ready)
        {
            const response: DataGridSearchWorkerResponse = { type: "ready" };
            globalThis.postMessage(response, { transfer: [] });
            if (pendingSearch !== null)
            {
                search(pendingSearch);
                pendingSearch = null;
            }
        }

        return;
    }
    if (ready)
    {
        search(event.data);
    }
    else
    {
        pendingSearch = event.data;
    }
});
