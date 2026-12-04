import { useEffect, useMemo, useState } from "react";
import type { CompiledDataGridColumn, DataGridFormatOptions } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { processBrowserBatchesAsync } from "#platform/shared/Async/ProcessBrowserBatches.ts";
import { useBrowserReady } from "#platform/shared/Async/UseBrowserReady.ts";
import { createDataGridSearchIndex, type IndexedDataGridRow } from "./DataGridSearchIndex.ts";

interface PreparedIndex<TRow extends DataGridRow>
{
    readonly rows: readonly TRow[];

    readonly columns: readonly CompiledDataGridColumn[];

    readonly formatOptions: DataGridFormatOptions | undefined;

    readonly result: { readonly index: readonly IndexedDataGridRow<TRow>[] } | { readonly error: unknown };
}

/** Keeps first-search preparation responsive without publishing a replaced dataset. */
export function useDataGridSearchIndex<TRow extends DataGridRow>(rows: readonly TRow[], columns: readonly CompiledDataGridColumn[], formatOptions: DataGridFormatOptions | undefined, enabled: boolean): { readonly index: readonly IndexedDataGridRow<TRow>[]; readonly pending: boolean }
{
    const cooperative = useBrowserReady() && typeof MessageChannel !== "undefined" && rows.length * columns.length >= 10_000;
    const synchronousIndex = useMemo(() => enabled && !cooperative ? createDataGridSearchIndex(rows, columns, formatOptions) : [], [ columns, cooperative, enabled, formatOptions, rows ]);
    const [ prepared, setPrepared ] = useState<PreparedIndex<TRow> | null>(() => enabled && !cooperative ? { rows, columns, formatOptions, result: { index: synchronousIndex } } : null);
    const matching = prepared?.rows === rows && prepared.columns === columns && prepared.formatOptions === formatOptions;
    if (!enabled && prepared !== null)
    {
        setPrepared(null);
    }

    useEffect(() =>
    {
        if (!enabled || !cooperative || matching)
        {
            return undefined;
        }
        const controller = new AbortController();
        const index: IndexedDataGridRow<TRow>[] = [];
        processBrowserBatchesAsync(rows.length, (start, end): void =>
        {
            index.push(...createDataGridSearchIndex(rows.slice(start, end), columns, formatOptions));
        }, controller.signal).then((): void =>
        {
            if (!controller.signal.aborted)
            {
                setPrepared({ rows, columns, formatOptions, result: { index } });
            }
        }).catch((error: unknown): void =>
        {
            if (!controller.signal.aborted)
            {
                setPrepared({ rows, columns, formatOptions, result: { error } });
            }
        });

        return (): void =>
        {
            controller.abort();
        };
    }, [ columns, cooperative, enabled, formatOptions, matching, rows ]);

    if (!enabled || !cooperative)
    {
        return { index: synchronousIndex, pending: false };
    }
    if (prepared?.rows !== rows || prepared.columns !== columns || prepared.formatOptions !== formatOptions)
    {
        return { index: [], pending: true };
    }
    if ("error" in prepared.result)
    {
        throw prepared.result.error;
    }

    return { index: prepared.result.index, pending: false };
}
