import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { HolderOutlined } from "@ant-design/icons";
import { Button, Checkbox, Select, theme } from "antd";
import { DataGridCellKinds } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import { Highlighter } from "#platform/controls/Highlighter/Highlighter.tsx";
import { DefaultDataGridLabels } from "#platform/controls/DataGrid/Contracts/DataGridLabels.ts";
import { useDataGridDrag } from "#platform/controls/DataGrid/Drag/UseDataGridDrag.ts";
import type { DataGridColumnSettingRowProps } from "./DataGridColumnSettingRowProps.ts";

/** Keeps drag ordering, matched column text and readable visibility/pinning controls together. */
export function DataGridColumnSettingRow<TRow extends DataGridRow = DataGridRow>(props: DataGridColumnSettingRowProps<TRow>): React.JSX.Element
{
    const { setting } = props;
    const labels = { ...DefaultDataGridLabels, ...props.labels };
    const technical = setting.column.kind === DataGridCellKinds.Action || setting.column.kind === DataGridCellKinds.Selection;
    const { ref, handleRef, enabled, dragging, dropTarget } = useDataGridDrag(setting.column.propertyName, "settings", technical);
    const { token } = theme.useToken();

    return (
        <div ref={ref} style={{ display: "flex", alignItems: "center", gap: token.marginXS, flexWrap: "wrap", border: `1px solid ${dropTarget ? token.colorPrimary : token.colorBorderSecondary}`, padding: token.paddingXS, borderRadius: token.borderRadiusSM, opacity: dragging ? 0.5 : 1 }}>
            {enabled ? <Button ref={handleRef} aria-label={labels.dragColumnLabel(setting.column)} icon={<HolderOutlined aria-hidden="true" />} size="small" type="text" styles={{ root: { touchAction: "none", cursor: "grab" } }} /> : null}
            <Checkbox aria-label={setting.column.displayName} checked={setting.visible} disabled={!setting.canHide && setting.visible} onChange={(event): void =>
            {
                props.onColumnVisibilityChange(setting.column.propertyName, event.target.checked);
            }}><Highlighter text={setting.column.displayName} tokens={props.searchTokens ?? []} /></Checkbox>
            <div style={{ display: "flex", gap: token.marginXS, marginInlineStart: "auto" }}>
                <Select
                    aria-label={labels.pinColumnLabel(setting.column)}
                    disabled={technical}
                    options={[ { label: labels.pinNoneLabel, value: "none" }, { label: labels.pinStartLabel, value: "start" }, { label: labels.pinEndLabel, value: "end" } ]}
                    size="small"
                    styles={{ root: { minWidth: 144, width: 144 } }}
                    value={setting.pinned === false ? "none" : setting.pinned}
                    onChange={(position): void =>
                    {
                        props.onColumnPin(setting.column.propertyName, position === "start" || position === "end" ? position : false);
                    }}
                />
            </div>
        </div>
    );
}
