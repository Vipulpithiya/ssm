import { EditOutlined, NumberOutlined, UserAddOutlined } from "@ant-design/icons";
import { Grid, Tag, theme } from "antd";
import { Tooltip } from "#platform/controls/Tooltip/Tooltip.tsx";
import { formatMasterCalendar } from "#platform/controls/DataGrid/Formatting/DataGridValueFormatter.ts";
import type { MasterRecordHeaderProps } from "./MasterRecordHeaderProps.ts";

function auditText(name: string | null, timestamp: string | null): string
{
    return timestamp === null ? name ?? "N/A" : `${name ?? "N/A"} · ${formatMasterCalendar(timestamp, "DATETIME_TZ")}`;
}

/** Identifies the saved record and its audit history above a master editor. */
export function MasterRecordHeader(props: MasterRecordHeaderProps): React.JSX.Element
{
    const { token } = theme.useToken();
    const screens = Grid.useBreakpoint();
    const fields = [
        { label: "Record", value: `${props.recordName} ( ${props.recordCode.toString()} )`, icon: <NumberOutlined aria-hidden="true" /> },
        { label: "Created by", value: auditText(props.createdBy, props.createdAt), icon: <UserAddOutlined aria-hidden="true" /> },
        { label: "Modified by", value: auditText(props.modifiedBy, props.modifiedAt), icon: <EditOutlined aria-hidden="true" /> },
    ];

    return (
        <section
            aria-label="Record information"
            style={{
                backgroundColor: token.colorFillAlter,
                borderBlockEnd: `${token.lineWidth}px solid ${token.colorBorderSecondary}`,
                display: "grid",
                gridTemplateColumns: screens.lg === true ? "minmax(0, 6fr) minmax(0, 9fr) minmax(0, 9fr)" : "minmax(0, 1fr)",
                alignItems: "center",
                gap: token.marginSM,
                minHeight: token.fontSizeLG * token.lineHeightLG + token.padding * 2,
                paddingBlock: token.paddingSM,
                paddingInline: token.paddingLG,
            }}
        >
            {fields.map((field) => (
                <div key={field.label} style={{ alignItems: "center", display: "flex", gap: token.marginXS, minWidth: 0 }}>
                    <span style={{ color: token.colorTextSecondary, flexShrink: 0, fontSize: token.fontSize, fontWeight: token.fontWeightStrong, whiteSpace: "nowrap" }}>{field.icon} {field.label}{":"}</span>
                    <Tooltip title={field.value}>
                        <button type="button" style={{ background: "transparent", border: 0, padding: 0, cursor: "help", minWidth: 0, maxWidth: "100%", textAlign: "start" }}>
                            <Tag variant="outlined" styles={{ root: { backgroundColor: token.colorPrimaryBg, borderColor: token.colorPrimaryBorder, color: token.colorPrimaryText, display: "block", fontSize: token.fontSize, fontWeight: token.fontWeightStrong, marginInlineEnd: 0, maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }}>{field.value}</Tag>
                        </button>
                    </Tooltip>
                </div>
            ))}
        </section>
    );
}
