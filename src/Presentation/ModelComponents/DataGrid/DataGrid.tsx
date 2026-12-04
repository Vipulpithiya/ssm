import { lazy, Suspense } from "react";
import { useDataGrid } from "@/Application/DataGrid/UseDataGrid";
import type { DataGridCommand, DataGridConfiguration } from "@/Domain/DataGrid/DataGridModel";
import { Button } from "@/Presentation/ModelComponents/Button/Button";
import { Message } from "@/Presentation/ModelComponents/Message/Message";
import { PageLoader } from "@/Presentation/ModelComponents/PageLoader/PageLoader";

const PlatformDataGridTable = lazy(() => import("./PlatformDataGridTable").then((module) => ({ default: module.PlatformDataGridTable })));

export interface DataGridProps {
    readonly queryString: string;
    readonly onCommand?: (command: DataGridCommand, configuration: DataGridConfiguration) => void;
}

/** Drop-in database-configured Grid: only the authorized Menu_Action_Route QString is required. */
export function DataGrid({ queryString, onCommand }: DataGridProps): React.JSX.Element
{
    const { initialized, identityKey, records } = useDataGrid(queryString);
    if (initialized.isPending || records.isPending && !initialized.isError) return <PageLoader label="Loading data grid…" />;
    if (initialized.isError || records.isError) return <Message severity="error">
        {"Unable to load Data Grid from UTCLSDMAPI. Check this menu's authorization and branch-scoped SQL configuration. "}
        <Button size="small" variant="text" onClick={(): void => {
            if (initialized.isError) void initialized.refetch();
            else void records.refetch();
        }}>Retry</Button>
    </Message>;
    const configuration = initialized.data!.configuration;
    const rows = records.data ?? [];
    const dispatch = (command: DataGridCommand): void => onCommand?.(command, configuration);
    const refresh = (): void => { void records.refetch(); };
    return <Suspense fallback={<PageLoader label="Loading data grid…" />}>
        <PlatformDataGridTable key={JSON.stringify(identityKey)} configuration={configuration} rows={rows}
            refreshing={records.isFetching} onCommand={dispatch} onRefresh={refresh} />
    </Suspense>;
}
