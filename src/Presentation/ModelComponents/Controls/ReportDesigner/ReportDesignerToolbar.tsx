import { AimOutlined, ArrowLeftOutlined, CloseOutlined, ExportOutlined, FilePdfOutlined, FullscreenExitOutlined, FullscreenOutlined, PlusOutlined, ReloadOutlined, SaveOutlined, SettingOutlined, TableOutlined, UploadOutlined } from "@ant-design/icons";
import { Dropdown, Flex, Space, Typography } from "antd";
import { Button } from "#platform/controls/Button/Button.tsx";
import { Tooltip } from "#platform/controls/Tooltip/Tooltip.tsx";
import type { ReportDesignerToolbarProps } from "./ReportDesignerToolbarProps.ts";
import styles from "./ReportDesigner.module.css";

/** Renders the available editing, printing, and layout actions. */
export function ReportDesignerToolbar(props: ReportDesignerToolbarProps): React.JSX.Element
{
    const { title, saveLabel, presets, fields, operation, stationerySetup, canWrite, showGrid, fullscreen } = props;
    const fullscreenLabel = fullscreen ? "Exit fullscreen" : "Fullscreen";
    const showArtwork = props.canUploadArtwork && !stationerySetup;

    return <div className={styles.toolbar} role="toolbar" aria-label="Report controls">
        <Flex align="center" gap={6}>
            {props.onBack === undefined ? null : (
                <Tooltip title="Back to Home"><Button size="small" variant="text" ariaLabel="Back to Home" icon={<ArrowLeftOutlined />} onClick={props.onBack} /></Tooltip>
            )}
            <Typography.Text strong>{title}</Typography.Text>
        </Flex>
        <Space size="small" wrap>
            <Space size={4}>
                {presets === undefined ? null : <Dropdown trigger={[ "click" ]} disabled={!canWrite} menu={{
                    items: presets.map(({ name }, index) => ({ key: String(index), label: name })),
                    onClick: ({ key }): void =>
                    {
                        const preset = presets[Number(key)];
                        if (preset !== undefined)
                        {
                            props.onPreset(preset.definition);
                        }
                    },
                }}><Button size="small" disabled={!canWrite}>{"Starter designs"}</Button></Dropdown>}
                {showArtwork ? <>
                    <Tooltip title="Upload A4 letterhead"><Button size="small" ariaLabel="Upload A4 letterhead" icon={<UploadOutlined />}
                        disabled={!canWrite} isLoading={operation === "upload"} onClick={props.onUpload} /></Tooltip>
                    {props.hasArtwork ? <Tooltip title="Remove artwork"><Button size="small" variant="text" ariaLabel="Remove artwork"
                        icon={<CloseOutlined />} disabled={!canWrite} onClick={props.onRemoveArtwork} /></Tooltip> : null}
                </> : null}
                <Tooltip title={saveLabel}><Button size="small" variant="primary" ariaLabel={saveLabel} icon={<SaveOutlined />}
                    disabled={!canWrite} isLoading={operation === "save"} onClick={props.onSave} /></Tooltip>
                <Tooltip title="Reopen saved layout"><Button size="small" variant="text" ariaLabel="Reopen saved layout" icon={<ReloadOutlined />}
                    disabled={operation !== null} isLoading={operation === "reopen"} onClick={props.onReopen} /></Tooltip>
                <Tooltip title="Publish layout"><Button size="small" variant="text" ariaLabel="Publish layout" icon={<ExportOutlined />}
                    disabled={!props.canPublish} isLoading={operation === "publish"} onClick={props.onPublish} /></Tooltip>
                <Tooltip title="Preview PDF"><Button size="small" variant="text" ariaLabel="Preview PDF" icon={<FilePdfOutlined />}
                    disabled={!props.canPreview} isLoading={props.printing} onClick={props.onPreview} /></Tooltip>
            </Space>
            <Space size={4}>
                {stationerySetup ? null : <Dropdown trigger={[ "click" ]} disabled={!canWrite} menu={{
                    items: fields.map(({ Value, Text }) => ({ key: Value, label: Text })),
                    onClick: ({ key }): void =>
                    {
                        props.onInsert(key);
                    },
                }}>
                    <Button size="small" variant="text" ariaLabel="Insert report field" title="Insert report field" aria-haspopup="menu"
                        icon={<PlusOutlined />} disabled={!canWrite} />
                </Dropdown>}
                <Tooltip title="Page setup"><Button size="small" variant="text" ariaLabel="Page setup" icon={<SettingOutlined />}
                    disabled={!canWrite} onClick={props.onPageSetup} /></Tooltip>
                <Tooltip title={showGrid ? "Hide 5 mm dot grid" : "Show 5 mm dot grid"}><Button size="small" variant={showGrid ? "default" : "text"}
                    ariaLabel="5 mm dot grid" aria-pressed={showGrid} icon={<TableOutlined />} onClick={props.onGrid} /></Tooltip>
                <Tooltip title={props.canSnap ? "Snap selected field to grid" : "Select one field to snap"}>
                    <Button size="small" variant="text" ariaLabel="Snap to Grid" icon={<AimOutlined />} disabled={!canWrite || !props.canSnap}
                        onClick={props.onSnap} />
                </Tooltip>
                <Tooltip title={fullscreenLabel}><Button size="small" variant="text" ariaLabel={fullscreenLabel} aria-pressed={fullscreen}
                    icon={fullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />} onClick={props.onFullscreen} /></Tooltip>
            </Space>
        </Space>
    </div>;
}
