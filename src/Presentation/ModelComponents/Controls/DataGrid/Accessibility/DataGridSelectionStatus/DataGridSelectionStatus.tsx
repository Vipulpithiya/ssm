import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { Flex, Typography } from "antd";
import { Subscribe } from "@tanstack/react-table";
import type { DataGridSelectionStatusProps } from "./DataGridSelectionStatusProps.ts";

/** Announces selection changes without causing the full grid to rerender. */
export function DataGridSelectionStatus<TRow extends DataGridRow = DataGridRow>(props: DataGridSelectionStatusProps<TRow>): React.JSX.Element
{
    return (
        <Flex aria-live="polite" gap="small">
            <Typography.Text type="secondary">{props.rowLabel(props.selectedRowCount)}</Typography.Text>
            <Subscribe source={props.table.atoms.cellSelection}>
                {() => <Typography.Text type="secondary">{props.cellLabel(props.table.getSelectedCellCount())}</Typography.Text>}
            </Subscribe>
        </Flex>
    );
}
