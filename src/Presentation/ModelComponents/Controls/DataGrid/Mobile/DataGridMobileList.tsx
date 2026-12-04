import { Alert, Spin, theme } from "antd";
import { useState } from "react";
import type { Row } from "@tanstack/react-table";
import { EmptyState } from "#platform/controls/EmptyState/EmptyState.tsx";
import { ErrorState } from "#platform/controls/ErrorState/ErrorState.tsx";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridMobileListProps } from "./DataGridMobileListProps.ts";
import type { DataGridFeatures } from "#platform/controls/DataGrid/State/DataGridFeatures.ts";
import { useVirtualViewport } from "#platform/shared/Virtualization/UseVirtualViewport.ts";
import { DataGridMobileControls } from "./DataGridMobileControls.tsx";
import { DataGridMobileDetails } from "./DataGridMobileDetails.tsx";
import { DataGridMobileRow } from "./DataGridMobileRow.tsx";
import { DataGridMobileTotals } from "./DataGridMobileTotals.tsx";

const scrollLayout = { display: "flex", flexDirection: "column", minHeight: 0 } as const;

function getMobileRowKey<TRow extends DataGridRow>(row: Row<DataGridFeatures<TRow>, TRow>): string
{
    return row.id;
}

/** Reuses one table/query while measuring compact rows and displaying current record details. */
export function DataGridMobileList<TRow extends DataGridRow>(view: DataGridMobileListProps<TRow>): React.JSX.Element
{
    const { token } = theme.useToken();
    const [ detailsId, setDetailsId ] = useState<string | null>(null);
    const busy = view.pending || view.searching || view.input.loading === true;
    const error = view.input.errorTitle !== undefined;
    const detailsRow = detailsId === null ? undefined : view.rows.find((row) => row.id === detailsId && !row.getIsGrouped());
    if (detailsId !== null && (detailsRow === undefined || busy || error))
    {
        setDetailsId(null);
    }
    const { items, totalSize, measureElement, scrollElement, setFocusedKey, virtual } = useVirtualViewport(view.rows, getMobileRowKey, 150, token.marginXS, false);
    function getMountedRows(): readonly { readonly row: Row<DataGridFeatures<TRow>, TRow>; readonly index: number; readonly start: number }[]
    {
        return virtual ? items.flatMap((item) =>
        {
            const row = view.rows[item.index];

            return row === undefined ? [] : [ { row, index: item.index, start: item.start } ];
        }) : view.rows.map((row, index) => ({ row, index, start: 0 }));

    }
    const mounted = getMountedRows();

    function renderRecords(): React.JSX.Element
    {
        return (
            <Spin spinning={busy} description={view.input.loadingDescription} styles={{ root: scrollLayout, container: scrollLayout }}>
                <div ref={scrollElement} aria-busy={busy} data-grid-mobile-list="true" style={{ boxSizing: "border-box", height: view.viewportHeight, maxHeight: view.viewportHeight === undefined ? "min(65dvh, 600px)" : undefined, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", padding: token.paddingXS }}>
                    {error ? <ErrorState title={view.input.errorTitle} actions={view.input.errorActions} description={view.input.errorDescription} /> : !busy && view.rows.length === 0 ? <EmptyState description={view.input.emptyDescription ?? view.labels.emptyDescriptionLabel} /> : null}
                    <ul inert={busy || error} aria-label={view.labels.gridLabel} style={{ display: "flex", flexDirection: "column", gap: virtual ? 0 : token.marginXS, height: virtual && !error ? totalSize : undefined, listStyle: "none", margin: 0, padding: 0, position: "relative" }}>
                        {error ? null : mounted.map(({ row, index, start }) => <li key={row.id} data-index={index} aria-posinset={index + 1} aria-setsize={view.rows.length} ref={virtual ? measureElement : undefined} style={virtual ? { insetInline: 0, position: "absolute", top: 0, transform: `translateY(${start}px)` } : undefined} onFocusCapture={(): void =>
                        {
                            setFocusedKey(row.id);
                        }} onPointerDownCapture={(): void =>
                        {
                            setFocusedKey(row.id);
                        }}><DataGridMobileRow row={row} labels={view.labels} onDetails={setDetailsId} /></li>)}
                    </ul>
                </div>
            </Spin>
        );
    }

    return (
        <>
            <DataGridMobileControls {...view} />
            {view.input.partialDataDescription === undefined ? null : <Alert showIcon title={view.input.partialDataDescription} type="warning" />}
            {renderRecords()}
            {!error && !busy && view.hasAggregates ? <DataGridMobileTotals {...view} /> : null}
            <DataGridMobileDetails row={detailsRow} open={detailsRow !== undefined && detailsId !== null && !busy && !error} onClose={(): void =>
            {
                setDetailsId(null);
            }} />
        </>
    );
}
