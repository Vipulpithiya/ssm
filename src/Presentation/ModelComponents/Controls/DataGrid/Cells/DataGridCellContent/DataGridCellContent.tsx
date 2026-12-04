import type { DataGridRow } from "#platform/controls/DataGrid/Contracts/DataGridRow.ts";
import type { CSSProperties } from "react";
import { DeleteOutlined, EditOutlined, InfoCircleFilled } from "@ant-design/icons";
import { Button, Checkbox, Image, Tag, theme, Typography } from "antd";
import { Tooltip } from "#platform/controls/Tooltip/Tooltip.tsx";
import { Confirmation } from "#platform/controls/Confirmation/Confirmation.tsx";
import { DataGridCellKinds, type CompiledDataGridColumn } from "#platform/controls/DataGrid/Columns/DataGridColumnContracts.ts";
import { DataGridActionIds, resolveDataGridAction } from "#platform/controls/DataGrid/Contracts/DataGridActionRegistry.ts";
import { formatDataGridValue } from "#platform/controls/DataGrid/Formatting/DataGridValueFormatter.ts";
import { guardViewerUrl } from "#platform/shared/Files/FileContracts.ts";
import { Highlighter } from "#platform/controls/Highlighter/Highlighter.tsx";
import type { DataGridCellContentProps } from "./DataGridCellContentProps.ts";

interface SpecialCellResult
{
    readonly content: React.JSX.Element | null;

    readonly handled: boolean;
}

function tooltipText(value: unknown, fallback: string): string
{
    if (!Array.isArray(value))
    {
        return fallback;
    }
    const values: string[] = [];
    for (const entry of value)
    {
        if (typeof entry === "string" || typeof entry === "number" || typeof entry === "boolean" || typeof entry === "bigint")
        {
            values.push(String(entry));
        }
    }

    return values.join(", ");
}

function actionIdentifier(value: unknown, rowId: string | undefined): string | undefined
{
    return typeof value === "string" && value.trim().length > 0 || typeof value === "number" && Number.isFinite(value) || typeof value === "bigint" ? String(value) : rowId;
}

function actionTooltip(label: string, value: unknown, rowId: string | undefined): string
{
    const identifier = actionIdentifier(value, rowId);

    return identifier === undefined ? label : `${label} (ID: ${identifier})`;
}

function confirmationDescription(verb: string, value: unknown, rowId: string | undefined): string
{
    const identifier = actionIdentifier(value, rowId);

    return identifier === undefined ? `Do you really want to ${verb} this record?` : `Do you really want to ${verb} ID: ${identifier}?`;
}

function renderActionOrSelection<TRow extends DataGridRow = DataGridRow>(props: DataGridCellContentProps<TRow>, informationColor: string): SpecialCellResult
{
    if (props.column.kind === DataGridCellKinds.Action)
    {
        const action = resolveDataGridAction(props.actionRegistry, props.column.actionId);
        if (action === undefined)
        {
            return { content: null, handled: true };
        }
        const deleteAction = props.column.actionId === DataGridActionIds.Delete;
        const approveAction = props.column.actionId === DataGridActionIds.Approve;
        const requiresConfirmation = deleteAction || approveAction;
        const dangerous = action.danger ?? deleteAction;
        const disabled = action.disabled?.(props.row) === true;
        const icon = action.icon ?? (props.column.actionId === DataGridActionIds.Edit ? <EditOutlined aria-hidden="true" /> : deleteAction ? <DeleteOutlined aria-hidden="true" /> : undefined);
        const button = (
            <Tooltip title={actionTooltip(action.label, props.value, props.rowId)}>
                <Button aria-label={action.label} danger={dangerous} disabled={disabled} icon={icon} size={props.touchTarget === true ? "large" : "small"} styles={{ root: props.touchTarget === true ? { height: 44, minWidth: 44 } : {} }} type={dangerous ? "default" : "primary"} onClick={(event): void =>
                {
                    if (!requiresConfirmation)
                    {
                        event.stopPropagation();
                        action.execute(props.row, props.rowIndex);
                    }
                }}>
                    {icon === undefined ? action.label : null}
                </Button>
            </Tooltip>
        );
        const content = requiresConfirmation
            ? (
                <Confirmation
                    description={confirmationDescription(deleteAction ? "delete" : "approve", props.value, props.rowId)}
                    disabled={disabled}
                    {...(approveAction ? { icon: <span style={{ color: informationColor }}><InfoCircleFilled aria-hidden="true" /></span> } : {})}
                    okButtonProps={{ danger: dangerous }}
                    title={action.label}
                    onCancel={(event): void =>
                    {
                        event?.stopPropagation();
                    }}
                    onConfirm={(event): void =>
                    {
                        event?.stopPropagation();
                        action.execute(props.row, props.rowIndex);
                    }}
                >
                    {button}
                </Confirmation>
            )
            : button;

        return { content, handled: true };
    }

    return props.column.kind === DataGridCellKinds.Selection ? { content: <Checkbox checked={props.value === true} disabled />, handled: true } : { content: null, handled: false };
}

function renderResourceCell<TRow extends DataGridRow = DataGridRow>(props: DataGridCellContentProps<TRow>, formattedValue: string): SpecialCellResult
{
    if (props.column.kind === DataGridCellKinds.Image)
    {
        const url = typeof props.value === "string" ? guardViewerUrl(props.value) : null;

        return { content: url === null ? null : <Image alt={props.column.displayName} height={20} preview src={url} width={20} />, handled: true };
    }
    if (props.column.kind === DataGridCellKinds.File || props.column.kind === DataGridCellKinds.Link)
    {
        const url = typeof props.value === "string" ? guardViewerUrl(props.value) : null;
        const content = url === null
            ? <Highlighter text={formattedValue} tokens={props.searchTokens ?? []} />
            : <Typography.Link href={url} rel="noopener noreferrer" target="_blank"><Highlighter text={formattedValue} tokens={props.searchTokens ?? []} /></Typography.Link>;

        return { content, handled: true };
    }
    if (props.column.kind === DataGridCellKinds.Tooltip)
    {
        const text = tooltipText(props.value, formattedValue);

        return { content: <Tooltip title={text}><Typography.Text>{text}</Typography.Text></Tooltip>, handled: true };
    }

    return { content: null, handled: false };
}

function cellTooltip(column: CompiledDataGridColumn, row: DataGridRow, formattedValue: string): string
{
    const field = column.definition?.Tooltip_Field;
    const value = field === undefined ? formattedValue : row[field];

    return typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? String(value) : "";
}

function valueContainerStyle(wrap: boolean, alignment: CSSProperties["textAlign"]): CSSProperties
{
    return { display: "block", minWidth: 0, overflow: wrap ? undefined : "hidden", overflowWrap: wrap ? "anywhere" : undefined, textAlign: wrap ? "start" : alignment, textOverflow: wrap ? undefined : "ellipsis", whiteSpace: wrap ? "normal" : "nowrap", width: "100%" };
}

/** Renders a compiled value with Ant Design defaults and application-owned actions. */
export function DataGridCellContent<TRow extends DataGridRow = DataGridRow>(props: DataGridCellContentProps<TRow>): React.JSX.Element | null
{
    const { token } = theme.useToken();
    if (props.column.kind === DataGridCellKinds.Hidden)
    {
        return null;
    }
    if (props.renderer !== undefined)
    {
        return <>{props.renderer({ column: props.column, row: props.row, rowIndex: props.rowIndex, value: props.value })}</>;
    }
    const actionOrSelection = renderActionOrSelection(props, token.colorInfo);
    if (actionOrSelection.handled)
    {
        return actionOrSelection.content;
    }
    const style = props.column.valueStyles?.find((rule) => rule.matches(props.value))?.style;
    const formattedValue = style?.Display_Text ?? formatDataGridValue(props.column, props.value, props.formatOptions);
    const title = cellTooltip(props.column, props.row, formattedValue);
    const wrap = props.wrap === true;
    const containerStyle = valueContainerStyle(wrap, props.column.alignment);
    const resourceCell = renderResourceCell(props, formattedValue);
    if (resourceCell.handled)
    {
        return <span title={title} style={containerStyle}>{resourceCell.content}</span>;
    }
    const colors = { default: token.colorText, success: token.colorSuccess, error: token.colorError, warning: token.colorWarning, info: token.colorInfo };
    const color = colors[style?.Color_Token ?? "default"];
    if (props.column.kind === DataGridCellKinds.Badge)
    {
        return <span style={containerStyle}><Tag title={title} variant="outlined" styles={{ root: { color: token.colorText, fontWeight: token.fontWeightStrong, whiteSpace: wrap ? "normal" : undefined } }} color={style?.Color_Token === "info" ? "processing" : style?.Color_Token ?? "default"}><Highlighter text={formattedValue} tokens={props.searchTokens ?? []} /></Tag></span>;
    }

    return <span title={title} style={{ ...containerStyle, color }}><Highlighter text={formattedValue} tokens={props.searchTokens ?? []} /></span>;
}
