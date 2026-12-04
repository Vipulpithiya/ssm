import { DeleteOutlined, EditOutlined, PrinterOutlined, ReloadOutlined } from "@ant-design/icons";
import { Button, Checkbox } from "antd";
import type { DataGridColumn, DataGridCommand, DataGridRow } from "@/Domain/DataGrid/DataGridModel";
import { Tooltip } from "#platform/controls/Tooltip/Tooltip.tsx";
import { displayValue } from "./DataGridCsv";
import "./DataGrid.css";

const actionIcons = {
    edit: EditOutlined,
    delete: DeleteOutlined,
    print: PrinterOutlined,
    "reset-password": ReloadOutlined,
};

interface CellProps
{
    readonly row: DataGridRow;
    readonly column: DataGridColumn;
    readonly onCommand?: (command: DataGridCommand) => void;
}

function DataGridActionCell({ row, column, onCommand, command }: CellProps & { readonly command: DataGridCommand["kind"] }): React.JSX.Element
{
    const value = row[column.field];
    const key = value == null ? "" : String(value);
    const actionLabel = command === "reset-password" ? "Reset Password"
        : command === "print" ? "Print" : column.heading || command;
    const Icon = actionIcons[command];
    const deleteAction = command === "delete";
    return <Tooltip title={key ? `${actionLabel} (ID: ${key})` : actionLabel}>
        <Button type={deleteAction ? "default" : "primary"} size="small"
            danger={deleteAction} icon={<Icon aria-hidden="true" />} className="data-grid__row-action"
            aria-label={actionLabel + " " + key}
            disabled={!key || onCommand === undefined}
            onClick={(event) => {
                event.stopPropagation();
                onCommand?.({ kind: command, key, row });
            }} />
    </Tooltip>;
}

export function DataGridCell({ row, column, onCommand }: CellProps): React.JSX.Element
{
    if (column.command) return <DataGridActionCell row={row} column={column} onCommand={onCommand} command={column.command} />;
    const value = row[column.field];
    if (column.kind === "checkbox") return <Checkbox aria-label={column.heading} disabled checked={value === true || value === 1} />;
    if (column.kind === "image")
    {
        const source = typeof value === "string" ? value : "";
        const safeSource = /^(?:https:\/\/|data:image\/(?:png|jpe?g|gif|webp);base64,)/iu.test(source);
        return safeSource ? <img className="data-grid__picture" src={source} alt={column.heading} /> : <span>—</span>;
    }
    if (column.kind === "link")
    {
        const href = typeof value === "string" ? value.trim() : "";
        if (/^https:\/\/[^\s]+$/iu.test(href)) return <a href={href} target="_blank" rel="noopener noreferrer">{href}</a>;
        return <span>{href || "—"}</span>;
    }
    return <DataGridValueCell row={row} column={column} />;
}

function DataGridValueCell({ row, column }: CellProps): React.JSX.Element
{
    const text = displayValue(row[column.field], column);
    const colorIndex = /C([1-5])$/u.exec(column.prefix)?.[1];
    const rawColor = colorIndex ? row["HC_ColorCAC" + colorIndex] : null;
    const color = typeof rawColor === "string" && /^[GRYBSP]$/iu.test(rawColor) ? rawColor.toUpperCase() : null;
    if (column.kind === "boolean")
    {
        const flag = text.trim();
        if (/^(yes|true|1|active)$/iu.test(flag)) return <span className="data-grid__boolean data-grid__boolean--yes">{text}</span>;
        if (/^(no|false|0|inactive)$/iu.test(flag)) return <span className="data-grid__boolean data-grid__boolean--no">{text}</span>;
    }
    return <span title={text} className={color ? "data-grid__color--" + color : undefined}>{text}</span>;
}
