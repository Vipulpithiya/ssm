import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { DataGridSettingsDrawerProps, DataGridColumnSetting } from "./DataGridSettingsDrawerProps.ts";

/** Configures one searchable settings row and its existing preference callbacks. */
export interface DataGridColumnSettingRowProps<TRow extends DataGridRow = DataGridRow>
{
    readonly labels: DataGridSettingsDrawerProps<TRow>["labels"];

    readonly onColumnPin: DataGridSettingsDrawerProps<TRow>["onColumnPin"];

    readonly onColumnVisibilityChange: DataGridSettingsDrawerProps<TRow>["onColumnVisibilityChange"];

    readonly searchTokens?: readonly string[];

    readonly setting: DataGridColumnSetting;
}
