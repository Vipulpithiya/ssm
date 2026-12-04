import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { Alert, Spin, theme } from "antd";
import { Subscribe } from "@tanstack/react-table";
import { useCallback, useMemo, useRef, type TableHTMLAttributes } from "react";
import { DataGridStatusOverlay } from "./DataGridStatusOverlay/DataGridStatusOverlay.tsx";
import type { DataGridCellFocusHandler } from "#platform/controls/DataGrid/Accessibility/DataGridKeyboard.ts";
import { VirtualGridBody } from "#platform/controls/DataGrid/Virtualization/VirtualGridBody/VirtualGridBody.tsx";
import { DataGridColumnWindow } from "#platform/controls/DataGrid/Virtualization/DataGridColumnWindow.tsx";
import { DataGridHeader } from "./DataGridHeader/DataGridHeader.tsx";
import { useDataGridViewportMetrics } from "./UseDataGridViewportMetrics.ts";
import type { DataGridViewportProps } from "./DataGridViewportProps.ts";

function tablePresentation(loading: boolean, empty: boolean, totalWidth: number): Pick<TableHTMLAttributes<HTMLTableElement>, "aria-hidden" | "tabIndex" | "style">
{
    const initialLoading = loading && empty;

    return {
        "aria-hidden": initialLoading,
        tabIndex: initialLoading ? -1 : 0,
        style: { borderCollapse: "separate", borderSpacing: 0, display: "grid", minWidth: "100%", visibility: initialLoading ? "hidden" : undefined, width: `var(--grid-width, ${totalWidth}px)` },
    };
}

/** Renders an independently scrollable virtual grid with adaptive height and semantic row positions. */
export function DataGridViewport<TRow extends DataGridRow = DataGridRow>(props: DataGridViewportProps<TRow>): React.JSX.Element
{
    const { token } = theme.useToken();
    const { frameRef, headerRef, scrollElementRef, scrollElement, headerHeight, viewportHeight, scrollbarHeight, attachScrollElement, error, empty, footerHeight, emptyBodyHeight, rowOffset, rowCount, columnCount } = useDataGridViewportMetrics(props);
    const focusCellRef = useRef<DataGridCellFocusHandler | null>(null);
    const table = props.headerGroups[0]?.headers[0]?.table;
    const columns = table?.getVisibleLeafColumns();
    const header = useMemo(() => table === undefined ? <DataGridHeader headerRef={headerRef} headerGroups={props.headerGroups} rowHeight={props.rowHeight} pinnedBackgroundColor={props.pinnedBackgroundColor} /> : (
        <Subscribe source={table.atoms.sorting}>
            {(sorting) => <DataGridHeader headerRef={headerRef} headerGroups={props.headerGroups} rowHeight={props.rowHeight} pinnedBackgroundColor={props.pinnedBackgroundColor} sorting={sorting} />}
        </Subscribe>
    ), [ table, headerRef, props.headerGroups, props.rowHeight, props.pinnedBackgroundColor ]);
    const body = useMemo(() => error || empty || scrollElement === null ? null : (
        <VirtualGridBody
            columns={columns}
            collapseLabel={props.collapseLabel}
            expandLabel={props.expandLabel}
            focusCellRef={focusCellRef}
            headerHeight={headerHeight}
            overscan={props.overscan}
            pinnedBackgroundColor={props.pinnedBackgroundColor}
            preparing={props.preparing}
            rowHeight={props.rowHeight}
            rowIndexOffset={rowOffset}
            rows={props.rows}
            selectedBackgroundColor={props.selectedBackgroundColor}
            stripedBackgroundColor={props.stripedBackgroundColor}
            scrollElementRef={scrollElementRef}
            viewportHeight={viewportHeight}
        />
    ), [ columns, error, empty, scrollElement, props.collapseLabel, props.expandLabel, headerHeight, props.overscan, props.pinnedBackgroundColor, props.preparing, props.rowHeight, rowOffset, props.rows, props.selectedBackgroundColor, props.stripedBackgroundColor, scrollElementRef, viewportHeight ]);
    const focusCell = useCallback<DataGridCellFocusHandler>((rowId, columnId): void =>
    {
        focusCellRef.current?.(rowId, columnId);
    }, []);

    return (
        <div ref={frameRef} style={{ display: "flex", flexDirection: "column", gap: token.marginSM, maxWidth: "100%", minWidth: 0, width: "100%" }}>
            {props.partialDataDescription === undefined ? null : <Alert showIcon title={props.partialDataDescription} type="warning" />}
            <Spin description={props.loadingDescription} spinning={props.loading}>
                <div style={{ position: "relative" }}>
                    <div
                        ref={attachScrollElement}
                        data-grid-viewport="true"
                        style={{
                            backgroundColor: props.pinnedBackgroundColor,
                            color: token.colorText,
                            fontSize: token.fontSize,
                            height: viewportHeight,
                            maxWidth: "100%",
                            minWidth: 0,
                            overflow: "auto",
                            overscrollBehavior: "contain",
                            position: "relative",
                            scrollbarWidth: "thin",
                            width: "100%",
                        }}
                    >
                        <DataGridColumnWindow scrollElementRef={scrollElementRef} table={table}>
                            <table
                                {...tablePresentation(props.loading, empty, props.totalWidth)}
                                aria-busy={props.loading}
                                aria-colcount={columnCount}
                                aria-label={props.gridLabel}
                                aria-rowcount={error ? props.headerGroups.length : rowCount}
                                role="grid"
                                onKeyDown={(event): void =>
                                {
                                    props.onKeyDown(event, focusCell);
                                }}
                            >
                                {header}
                                {body}
                                {!error && empty ? <tbody aria-hidden="true" style={{ display: "block", height: emptyBodyHeight }} /> : null}
                                {error ? null : props.footer}
                            </table>
                        </DataGridColumnWindow>
                    </div>
                    {error || empty ? <DataGridStatusOverlay loading={props.loading} loadingDescription={props.loadingDescription} emptyDescription={props.emptyDescription} errorTitle={props.errorTitle} errorActions={props.errorActions} errorDescription={props.errorDescription} footerHeight={footerHeight + scrollbarHeight + 1} headerHeight={headerHeight + 1} /> : null}
                </div>
            </Spin>
        </div>
    );
}
