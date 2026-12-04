import { Table, type TableColumnsType } from "antd";

export interface ActivityDisplay
{
    readonly date: Date | null;
    readonly ip: string;
    readonly device: string;
    readonly location: string;
    readonly accuracy: string;
}

const dateFormat = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

const columns: TableColumnsType<ActivityDisplay> = [
    { title: "Login Date & Time", dataIndex: "date", width: 200,
        sorter: (a, b) => (a.date?.getTime() ?? 0) - (b.date?.getTime() ?? 0),
        render: (date: Date | null) => date === null ? "—" : dateFormat.format(date) },
    { title: "IP address", dataIndex: "ip", width: 165, sorter: (a, b) => a.ip.localeCompare(b.ip) },
    { title: "Device", dataIndex: "device", width: 240, sorter: (a, b) => a.device.localeCompare(b.device) },
    { title: "Location", dataIndex: "location", width: 230, sorter: (a, b) => a.location.localeCompare(b.location) },
    { title: "Accuracy (m)", dataIndex: "accuracy", width: 130, align: "right",
        sorter: (a, b) => (Number(a.accuracy) || 0) - (Number(b.accuracy) || 0) },
];

/** Grid internals are loaded on demand after the login-history API returns rows. */
export function ActivityGrid({ rows }: { readonly rows: readonly ActivityDisplay[] }): React.JSX.Element
{
    return <Table className="account-activity-table" columns={columns} size="small" pagination={false}
        dataSource={rows.map((row, key) => ({ ...row, key }))} scroll={{ x: 965 }} />;
}
