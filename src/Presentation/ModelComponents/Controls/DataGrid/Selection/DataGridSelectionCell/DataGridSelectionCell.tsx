import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { Checkbox } from "antd";
import { Subscribe } from "@tanstack/react-table";
import type { DataGridSelectionCellProps } from "./DataGridSelectionCellProps.ts";

/** Renders row selection while preserving Shift-range click metadata. */
export function DataGridSelectionCell<TRow extends DataGridRow = DataGridRow>(props: DataGridSelectionCellProps<TRow>): React.JSX.Element
{
    return (
        <Subscribe source={props.row.table.atoms.rowSelection} selector={() => ({ selected: props.row.getIsSelected(), indeterminate: props.row.getIsSomeSelected() })}>
            {({ selected, indeterminate }) => (
                <Checkbox
                    aria-label={props.label}
                    checked={selected}
                    disabled={!props.row.getCanSelect()}
                    indeterminate={indeterminate}
                    styles={{ root: props.touchTarget === true ? { alignItems: "center", justifyContent: "center", minHeight: 44, minWidth: 44 } : {} }}
                    onClick={props.row.getToggleSelectedHandler({ deselectParents: true, selectChildren: false })}
                />
            )}
        </Subscribe>
    );
}
