import { CaretDownOutlined } from "@ant-design/icons";
import { theme, Typography } from "antd";
import { useState, type CSSProperties, type ReactNode } from "react";
import { OpenAiChatCompletionsUrl, type HealthCheckRow } from "./HealthCheckRows.ts";
import type { HealthCheckTableProps } from "./HealthCheckTableProps.ts";
import { HealthCheckStatusTag } from "./HealthCheckStatusTag.tsx";
import { formatHealthCheckTime } from "./HealthCheckValues.ts";
import styles from "./HealthCheckTable.module.css";

const OpenAiApiReference = "https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create";
const OpenAiModelsReference = "https://developers.openai.com/api/reference/resources/models/methods/list";
const OpenAiStatusUrl = "https://status.openai.com/";
const LatencyFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const MissingValue = "—";

function groupRows(rows: readonly HealthCheckRow[]): ReadonlyMap<string, readonly HealthCheckRow[]>
{
    const groups = new Map<string, HealthCheckRow[]>();
    for (const row of rows)
    {
        const group = groups.get(row.group);
        if (group === undefined)
        {
            groups.set(row.group, [ row ]);
        }
        else
        {
            group.push(row);
        }
    }

    return groups;
}

function renderDetails(row: HealthCheckRow): ReactNode
{
    const detail = row.detail ?? MissingValue;

    return row.endpoint === OpenAiChatCompletionsUrl ? <>
        <div>{detail}</div>
        <div className={styles.references}>
            <Typography.Link href={OpenAiApiReference} rel="noopener noreferrer" target="_blank">{"Chat API"}</Typography.Link>
            <Typography.Link href={OpenAiModelsReference} rel="noopener noreferrer" target="_blank">{"Models"}</Typography.Link>
            <Typography.Link href={OpenAiStatusUrl} rel="noopener noreferrer" target="_blank">{"OpenAI status"}</Typography.Link>
        </div>
    </> : detail;
}

/** Displays service checks in a dedicated table with expandable service groups. */
export function HealthCheckTable({ rows }: HealthCheckTableProps): React.JSX.Element
{
    const [ collapsed, setCollapsed ] = useState<ReadonlySet<string>>(() => new Set());
    const { token } = theme.useToken();
    const palette: CSSProperties & Record<`--${string}`, string> = {
        borderRadius: token.borderRadiusLG,
        "--health-surface": token.colorBgContainer,
        "--health-header": token.colorFillQuaternary,
        "--health-group": token.colorFillTertiary,
        "--health-border": token.colorBorderSecondary,
        "--health-text": token.colorText,
        "--health-muted": token.colorTextSecondary,
        "--health-focus": token.colorPrimary,
    };

    function toggleGroup(name: string): void
    {
        setCollapsed((current) =>
        {
            const next = new Set(current);
            if (!next.delete(name))
            {
                next.add(name);
            }

            return next;
        });
    }

    return <section className={styles.frame} style={palette} aria-label="Service health checks table">
        <table className={styles.table} aria-label="Service health checks">
            <colgroup>
                <col className={styles.serviceColumn} />
                <col className={styles.statusColumn} />
                <col className={styles.endpointColumn} />
                <col className={styles.timeColumn} />
                <col className={styles.latencyColumn} />
                <col className={styles.detailsColumn} />
            </colgroup>
            <thead>
                <tr>
                    <th scope="col">{"Service"}</th>
                    <th scope="col" className={styles.center}>{"Status"}</th>
                    <th scope="col">{"Endpoint"}</th>
                    <th scope="col" className={styles.center}>{"Last checked"}</th>
                    <th scope="col" className={styles.center}>{"Latency (ms)"}</th>
                    <th scope="col">{"Details"}</th>
                </tr>
            </thead>
            {[ ...groupRows(rows) ].map(([ name, checks ]) =>
            {
                const expanded = !collapsed.has(name);

                return <tbody key={name}>
                    <tr className={styles.group}>
                        <th scope="rowgroup" colSpan={6}>
                            <button className={styles.groupButton} type="button" aria-expanded={expanded} onClick={(): void =>
                            {
                                toggleGroup(name);
                            }}>
                                <span className={styles.caret} aria-hidden="true"><CaretDownOutlined /></span>
                                {name}
                            </button>
                        </th>
                    </tr>
                    {expanded ? checks.map((row) => <tr className={styles.check} key={row.id}>
                        <th scope="row">{row.name}</th>
                        <td className={styles.center}><HealthCheckStatusTag status={row.status} /></td>
                        <td>{row.endpoint === null ? MissingValue : <Typography.Link href={row.endpoint} rel="noopener noreferrer" target="_blank">{row.endpoint}</Typography.Link>}</td>
                        <td className={styles.center}>{row.checkedAt === null ? MissingValue : <time dateTime={row.checkedAt}>{formatHealthCheckTime(row.checkedAt)}</time>}</td>
                        <td className={styles.center}>{row.durationMilliseconds === null ? MissingValue : LatencyFormat.format(row.durationMilliseconds)}</td>
                        <td>{renderDetails(row)}</td>
                    </tr>) : null}
                </tbody>;
            })}
        </table>
    </section>;
}
