import type { DataGridSearchState } from "#platform/controls/DataGrid/Contracts/DataGridQuery.ts";
import type { DataGridSearchDocument } from "./DataGridSearchIndex.ts";

/** Messages accepted by the local grid-search worker. */
export type DataGridSearchWorkerRequest = {
    readonly documents: readonly DataGridSearchDocument[];

    /** Appends a bounded batch instead of replacing the previous document set. */
    readonly append?: boolean;

    /** Searches remain queued until the final batch; omitted for legacy whole-set initialization. */
    readonly complete?: boolean;

    readonly type: "initialize";

} | {
    readonly requestId: number;

    readonly search: DataGridSearchState;

    readonly type: "search";
};

/** Results produced by the local grid-search worker. */
export type DataGridSearchWorkerResponse = {
    readonly type: "ready";

} | {
    readonly indexes: Uint32Array;

    readonly requestId: number;

    readonly type: "result";
};
