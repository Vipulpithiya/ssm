import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import { ClearOutlined, MenuFoldOutlined, MenuUnfoldOutlined, ColumnWidthOutlined, CopyOutlined, DesktopOutlined, FileExcelOutlined, FilePdfOutlined, FullscreenOutlined, MobileOutlined, MoreOutlined, ReloadOutlined, SettingOutlined, UndoOutlined } from "@ant-design/icons";
import { Button, Dropdown, Grid, Space, theme, type MenuProps } from "antd";
import { Tooltip } from "#platform/controls/Tooltip/Tooltip.tsx";
import { expandDataGridGroups } from "#platform/controls/DataGrid/State/DataGridTableState.ts";
import { useState } from "react";
import { Subscribe } from "@tanstack/react-table";
import type { DataGridToolbarProps } from "./DataGridToolbarProps.ts";
import type { DataGridExportFormat } from "#platform/controls/DataGrid/Contracts/DataGridInteractionContracts.ts";

/** Renders one responsive action/search toolbar without bundling export or mail engines. */
export function DataGridToolbar<TRow extends DataGridRow = DataGridRow>(props: DataGridToolbarProps<TRow>): React.JSX.Element
{
    const { token } = theme.useToken();
    const [ menuOpen, setMenuOpen ] = useState(false);
    const screens = Grid.useBreakpoint();
    const compact = screens.md !== true;
    const labels = props.labels;

    function renderExports(): React.JSX.Element | null
    {
        const formats: readonly DataGridExportFormat[] = props.exportFormats ?? [ "excel" ];
        if (props.onExport === undefined || formats.length === 0)
        {
            return null;
        }
        const orderedFormats: readonly DataGridExportFormat[] = [ "excel", "pdf", "csv" ];
        const availableFormats = new Set(formats);
        const exportingFormats = new Set(props.exportingFormats);

        return <>{orderedFormats.flatMap((format) =>
        {
            if (!availableFormats.has(format))
            {
                return [];
            }
            const label = format === "csv" ? "Export CSV" : format === "pdf" ? labels.pdfExportLabel : labels.excelExportLabel;
            const exporting = props.exportingFormats === undefined ? props.exporting === true : exportingFormats.has(format);

            return [ <Tooltip key={format} title={label}><Button aria-label={label} icon={format === "pdf" ? <FilePdfOutlined aria-hidden="true" /> : <FileExcelOutlined aria-hidden="true" />} loading={exporting} disabled={props.exportDisabled === true || exporting} onClick={(): void => props.onExport?.(format)} /></Tooltip> ];
        })}</>;
    }

    return (
        <>
            {props.filterContent === undefined ? null : (
                <div style={{ background: token.colorFillAlter, borderBottom: `${token.lineWidth}px solid ${token.colorBorderSecondary}`, borderStartStartRadius: token.borderRadiusLG, borderStartEndRadius: token.borderRadiusLG, padding: token.padding, minWidth: 0 }}>
                    {props.filterContent}
                </div>
            )}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: token.marginSM, borderBottom: props.groupingPanelVisible ? undefined : `${token.lineWidth}px solid ${token.colorBorderSecondary}`, padding: token.paddingSM, minWidth: 0 }}>
                <Subscribe source={props.table.atoms.cellSelection} selector={(selection) => menuOpen ? selection : null}>
                    {() =>
                    {
                        const items: MenuProps["items"] = props.copyActions().map((action) => ({ disabled: action.disabled, key: action.key, label: action.label, onClick: action.onSelect }));
                        const moreItems: MenuProps["items"] = [
                            { children: items, icon: <CopyOutlined />, key: "copy", label: labels.copyMenuLabel },
                            { icon: <UndoOutlined />, key: "reset", label: labels.resetGridLabel, onClick: props.onReset },
                            ...(props.onFullscreen === undefined ? [] : [ { icon: <FullscreenOutlined />, key: "fullscreen", label: props.fullscreenLabel, onClick: props.onFullscreen } ]),
                        ];

                        return (
                            <div role="toolbar" aria-label={`${labels.gridLabel} actions`} style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap", minWidth: 0 }}>
                                {renderExports()}
                                {props.onMobileListChange === undefined ? null : <fieldset aria-label="Record view" style={{ border: 0, margin: 0, padding: 0 }}><Space.Compact><Tooltip title="Table view"><Button aria-label="Table view" aria-pressed={props.mobileList !== true} icon={<DesktopOutlined />} type={props.mobileList !== true ? "primary" : "default"} onClick={(): void => props.onMobileListChange?.(false)} /></Tooltip><Tooltip title="Mobile list view"><Button aria-label="Mobile list view" aria-pressed={props.mobileList === true} icon={<MobileOutlined />} type={props.mobileList === true ? "primary" : "default"} onClick={(): void => props.onMobileListChange?.(true)} /></Tooltip></Space.Compact></fieldset>}
                                {props.mobileList === true ? null : <Tooltip title={labels.autoFitAllLabel}><Button aria-label={labels.autoFitAllLabel} icon={<ColumnWidthOutlined />} onClick={props.onAutoFit} /></Tooltip>}
                                <Tooltip title={labels.settingsLabel}><Button aria-label={labels.settingsLabel} icon={<SettingOutlined />} onClick={props.onSettings} /></Tooltip>
                                {props.onRefresh === undefined ? null : <Tooltip title={labels.refreshLabel}><Button aria-label={labels.refreshLabel} icon={<ReloadOutlined />} loading={props.refreshing === true} onClick={props.onRefresh} /></Tooltip>}
                                {compact ? (
                                    <Dropdown menu={{ items: moreItems }} onOpenChange={setMenuOpen} trigger={[ "click" ]}>
                                        <Button aria-label="More grid actions" icon={<MoreOutlined />} />
                                    </Dropdown>
                                ) : (
                                    <>
                                        <Tooltip title={labels.resetGridLabel}><Button aria-label={labels.resetGridLabel} icon={<UndoOutlined />} onClick={props.onReset} /></Tooltip>
                                        <Dropdown menu={{ items }} onOpenChange={setMenuOpen} trigger={[ "click" ]}><Button aria-label={typeof labels.copyMenuLabel === "string" ? labels.copyMenuLabel : "Copy"} icon={<CopyOutlined />} /></Dropdown>
                                        {props.onFullscreen === undefined ? null : <Tooltip title={props.fullscreenLabel}><Button aria-label={typeof props.fullscreenLabel === "string" ? props.fullscreenLabel : "Fullscreen"} icon={<FullscreenOutlined />} onClick={props.onFullscreen} /></Tooltip>}
                                    </>
                                )}
                                {props.hasGrouping !== true ? null : (
                                    <>
                                        <Tooltip title={labels.expandAllGroupsLabel}><Button aria-label={labels.expandAllGroupsLabel} icon={<MenuUnfoldOutlined />} onClick={(): void =>
                                        {
                                            expandDataGridGroups(props.table);
                                        }} /></Tooltip>
                                        <Tooltip title={labels.collapseAllGroupsLabel}><Button aria-label={labels.collapseAllGroupsLabel} icon={<MenuFoldOutlined />} onClick={(): void =>
                                        {
                                            props.table.toggleAllRowsExpanded(false);
                                            props.table.firstPage();
                                        }} /></Tooltip>
                                        <Tooltip title={labels.clearGroupingLabel}><Button aria-label={labels.clearGroupingLabel} icon={<ClearOutlined />} onClick={(): void =>
                                        {
                                            props.table.setGrouping([]);
                                        }} /></Tooltip>
                                    </>
                                )}
                            </div>
                        );
                    }}
                </Subscribe>
                {props.search === undefined ? null : <div data-platform-grid-search="true" style={{ flex: compact ? "1 1 100%" : "0 1 280px", minWidth: 0, width: compact ? "100%" : 280, marginInlineStart: compact ? 0 : "auto" }}>{props.search}</div>}
            </div>
        </>
    );
}
