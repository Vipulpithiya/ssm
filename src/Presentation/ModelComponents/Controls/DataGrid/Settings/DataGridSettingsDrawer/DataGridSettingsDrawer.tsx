import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { useState } from "react";
import { Button, Flex, Input, Switch, Typography } from "antd";
import { DefaultDataGridLabels } from "#platform/controls/DataGrid/Contracts/DataGridLabels.ts";
import { createSearchTokens, createSearchText, matchesSearchText } from "#platform/shared/Search/SearchEngine.ts";
import { DataGridColumnSettingRow } from "./DataGridColumnSettingRow.tsx";
import { createDataGridConfiguration, DataGridDensities, DataGridSearchModes } from "#platform/controls/DataGrid/Contracts/DataGridConfiguration.ts";
import { Drawer } from "#platform/controls/Drawer/Drawer.tsx";
import { SegmentedControl } from "#platform/controls/SegmentedControl/SegmentedControl.tsx";
import type { DataGridSettingsDrawerProps } from "./DataGridSettingsDrawerProps.ts";

/** Renders density and global/per-column search settings with Ant Design defaults. */
export function DataGridSettingsDrawer<TRow extends DataGridRow = DataGridRow>(props: DataGridSettingsDrawerProps<TRow>): React.JSX.Element
{
    const [ search, setSearch ] = useState("");
    const labels = { ...DefaultDataGridLabels, ...props.labels };
    const tokens = createSearchTokens(search);
    const columns = props.columns.filter((setting) => matchesSearchText(createSearchText([ setting.column.displayName, setting.column.propertyName ]), tokens));

    return (
        <Drawer open={props.open} title={labels.settingsTitle} size={480} styles={{ header: { minHeight: 64, boxSizing: "border-box" } }} onClose={(): void =>
        {
            setSearch("");
            props.onClose();
        }}>
            <Flex gap="middle" vertical>
                <Typography.Text strong>{labels.densityLabel}</Typography.Text>
                <SegmentedControl
                    block
                    onChange={(density): void =>
                    {
                        props.onChange(createDataGridConfiguration({ ...props.configuration, density }));
                    }}
                    options={[
                        { label: labels.compactDensityLabel, value: DataGridDensities.Compact },
                        { label: labels.standardDensityLabel, value: DataGridDensities.Standard },
                        { label: labels.comfortableDensityLabel, value: DataGridDensities.Comfortable },
                    ]}
                    value={props.configuration.density}
                />
                <Typography.Text strong>{labels.searchModeLabel}</Typography.Text>
                <SegmentedControl
                    block
                    onChange={(searchMode): void =>
                    {
                        props.onChange(createDataGridConfiguration({ ...props.configuration, searchMode }));
                    }}
                    options={[
                        { label: labels.globalSearchModeLabel, value: DataGridSearchModes.Global },
                        { label: labels.columnSearchModeLabel, value: DataGridSearchModes.Column },
                    ]}
                    value={props.configuration.searchMode}
                />
                <Flex align="center" justify="space-between">
                    <Typography.Text strong>{labels.stripedRowsLabel}</Typography.Text>
                    <Switch
                        aria-label={labels.stripedRowsLabel}
                        checked={props.configuration.stripedRows}
                        onChange={(stripedRows): void =>
                        {
                            props.onChange(createDataGridConfiguration({ ...props.configuration, stripedRows }));
                        }}
                    />
                </Flex>
                <Typography.Text strong>{labels.columnsLabel}</Typography.Text>
                <Input aria-label={labels.columnSettingsSearchLabel} placeholder={labels.columnSettingsSearchLabel} autoComplete="off" allowClear value={search} onChange={(event): void =>
                {
                    setSearch(event.target.value);
                }} />
                {columns.length === 0 ? <Typography.Text type="secondary">{labels.noColumnsFoundLabel}</Typography.Text> : null}
                {columns.map((setting) => (
                    <DataGridColumnSettingRow key={setting.column.propertyName} setting={setting} labels={labels} searchTokens={tokens} onColumnPin={props.onColumnPin} onColumnVisibilityChange={props.onColumnVisibilityChange} />
                ))}
                <Button onClick={props.onReset}>{labels.resetSettingsLabel}</Button>
            </Flex>
        </Drawer>
    );
}
