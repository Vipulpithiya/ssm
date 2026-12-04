import { ReloadOutlined } from "@ant-design/icons";
import { Flex, Typography } from "antd";
import { useMemo, useState } from "react";
import type { HealthCheck } from "@citl/platform-core";
import { Button } from "#platform/controls/Button/Button.tsx";
import { Spinner } from "#platform/controls/Spinner/Spinner.tsx";
import type { HealthCheckConnectionStates } from "./HealthCheckConnectionStates.ts";
import { HealthCheckTable } from "./HealthCheckTable.tsx";
import { createHealthCheckRows } from "./HealthCheckRows.ts";
import { HealthCheckSummary } from "./HealthCheckSummary.tsx";
import type { HealthChecksDashboardProps } from "./HealthChecksDashboardProps.ts";
import { HealthChecksTitle } from "./HealthChecksNavigation.ts";

const NoChecks: readonly HealthCheck[] = [];
const NoConnections: HealthCheckConnectionStates = {};

/** Shows current scopes in one health table without interrupting quiet refreshes. */
export function HealthChecksDashboard({ application, company, connections = NoConnections, onRefresh }: HealthChecksDashboardProps): React.JSX.Element
{
    const [ refreshing, setRefreshing ] = useState(false);
    const applicationChecks = application.data?.snapshot?.checks ?? NoChecks;
    const companyChecks = company?.data?.snapshot?.checks ?? NoChecks;
    const origin = typeof window === "undefined" ? "" : window.location.origin;
    const rows = useMemo(() => createHealthCheckRows(applicationChecks, companyChecks, connections, origin), [ applicationChecks, companyChecks, connections, origin ]);

    if (application.isPending)
    {
        return <Spinner fullscreen size="large" description="Loading health checks" />;
    }

    function refresh(): void
    {
        setRefreshing(true);
        onRefresh().catch((): undefined => undefined).finally((): void =>
        {
            setRefreshing(false);
        });
    }

    return <Flex vertical gap="middle">
        <Flex wrap="wrap" gap="small" align="center" justify="space-between">
            <Typography.Title level={1} styles={{ root: { fontSize: "1.5rem", margin: 0 } }}>{HealthChecksTitle}</Typography.Title>
            <Button icon={<ReloadOutlined aria-hidden="true" />} isLoading={refreshing} onClick={refresh}>{"Refresh"}</Button>
        </Flex>
        <Flex wrap="wrap" gap="middle">
            <HealthCheckSummary title="Application" read={application} />
            {company === undefined ? null : <HealthCheckSummary title="Active company" read={company} />}
        </Flex>
        <HealthCheckTable rows={rows} />
    </Flex>;
}
