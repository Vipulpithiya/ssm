import { Alert, Flex, Typography } from "antd";
import type { HealthCheckSummaryProps } from "./HealthCheckSummaryProps.ts";
import { Spinner } from "#platform/controls/Spinner/Spinner.tsx";
import { HealthCheckStatusTag } from "./HealthCheckStatusTag.tsx";
import { formatHealthCheckTime } from "./HealthCheckValues.ts";

/** Presents current or stale evidence above the health table. */
export function HealthCheckSummary({ title, read }: HealthCheckSummaryProps): React.JSX.Element
{
    const snapshot = read.data?.snapshot ?? null;
    const accessDenied = read.data?.accessDenied ?? null;

    return <section aria-label={title}><Flex vertical gap="small">
        <Flex wrap="wrap" align="center" gap="small">
            <Typography.Title level={2} styles={{ root: { fontSize: "1rem", margin: 0 } }}>{title}</Typography.Title>
            {snapshot === null ? null : <><HealthCheckStatusTag status={snapshot.status} /><Typography.Text type="secondary">{"Last checked "}<time dateTime={snapshot.checkedAt}>{formatHealthCheckTime(snapshot.checkedAt)}</time></Typography.Text></>}
        </Flex>
        {accessDenied === null ? null : <Alert showIcon type="error" title={accessDenied} />}
        {read.error === null ? null : <Alert showIcon type={snapshot === null ? "error" : "warning"} title={snapshot === null ? "Health checks unavailable" : "Health checks are stale"} description={read.error.message} />}
        {read.isPending ? <Spinner description={`Loading ${title.toLowerCase()} health checks`} /> : null}
    </Flex></section>;
}
