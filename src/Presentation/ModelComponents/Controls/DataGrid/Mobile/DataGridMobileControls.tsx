import { SortAscendingOutlined, SortDescendingOutlined } from "@ant-design/icons";
import { Select, theme } from "antd";
import { Button } from "#platform/controls/Button/Button.tsx";
import { DataGridSearchBox } from "#platform/controls/DataGrid/Search/DataGridSearchBox.tsx";
import { DataGridSelectionHeader } from "#platform/controls/DataGrid/Selection/DataGridSelectionHeader/DataGridSelectionHeader.tsx";
import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { isDataGridMobileDataColumn } from "./DataGridMobileColumns.ts";
import type { DataGridMobileControlsProps } from "./DataGridMobileControlsProps.ts";

/** Keeps compact sorting, selection and column filters on the same table state. */
export function DataGridMobileControls<TRow extends DataGridRow>(view: DataGridMobileControlsProps<TRow>): React.JSX.Element
{
    const { token } = theme.useToken();
    const busy = view.pending || view.searching || view.input.loading === true;
    const columns = view.table.getAllLeafColumns().filter((column) => column.getIsVisible() && column.columnDef.meta !== undefined && isDataGridMobileDataColumn(column.columnDef.meta.column));
    const sorting = view.dataGridQuery.sorting[0];
    const selectedSort = sorting === undefined ? undefined : view.table.getColumn(sorting.propertyName);
    const hasSelection = view.table.getAllLeafColumns().some((column) => column.getIsVisible() && column.columnDef.meta?.column.kind === "selection");

    return (
        <div inert={busy} style={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: token.marginSM, padding: token.paddingSM }}>
            {hasSelection ? <DataGridSelectionHeader label={view.labels.selectAllRowsLabel} table={view.table} touchTarget /> : null}
            <Select<string> allowClear aria-label="Sort records by" placeholder="Sort by" options={columns.filter((column) => column.getCanSort()).map((column) => ({ value: column.id, label: column.columnDef.meta?.column.displayName ?? column.id }))} styles={{ root: { flex: 1, minWidth: 140 } }} value={sorting?.propertyName ?? null} onChange={(value: string | undefined): void =>
            {
                if (value === undefined)
                {
                    view.table.setSorting([]);
                }
                else
                {
                    view.table.getColumn(value)?.toggleSorting(false, false);
                }
            }} />
            <Button ariaLabel={sorting?.descending === true ? "Sort ascending" : "Sort descending"} disabled={selectedSort === undefined} icon={sorting?.descending === true ? <SortAscendingOutlined /> : <SortDescendingOutlined />} size="large" variant="text" onClick={(): void => selectedSort?.toggleSorting(sorting?.descending !== true, false)} />
            {view.configuration.searchMode !== "column" ? null : <details style={{ flexBasis: "100%" }}><summary style={{ cursor: "pointer", paddingBlock: token.paddingSM }}>{"Column filters"}</summary><div style={{ display: "grid", gap: token.marginSM }}>
                {columns.filter((column) => column.columnDef.meta?.column.searchable === true).map((column) => <div key={column.id} style={{ display: "grid", gap: token.marginXXS }}><span>{column.columnDef.meta?.column.displayName}</span><DataGridSearchBox key={`${view.searchState.draftKey}:${column.id}`} ariaLabel={`Search ${column.columnDef.meta?.column.displayName ?? column.id}`} value={view.searchState.columnQueries[column.id] ?? ""} searchDelayMilliseconds={view.configuration.searchDelayMilliseconds} onDraftChange={(value): void =>
                {
                    view.searchState.onColumnSearchChange(column.id, value);
                }} onChange={(value): void =>
                {
                    view.searchState.onColumnSearch(column.id, value);
                }} /></div>)}
            </div></details>}
        </div>
    );
}
