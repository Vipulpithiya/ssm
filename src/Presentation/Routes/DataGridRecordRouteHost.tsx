import { Suspense } from "react";
import { useLocation } from "react-router-dom";
import { useDataGridInitialization } from "@/Application/DataGrid/UseDataGrid";
import { dataGridRecordTarget, matchesDataGridRecordTarget, type DataGridRecordContext } from "@/Application/Navigation/DataGridRecordRoute";
import { resolveMenuActionRoute } from "@/Application/Navigation/MenuActionRoute";
import type { MenuAction, MenuNode } from "@/Domain/Navigation/Index";
import { parseDataGridColumn } from "@/Domain/DataGrid/DataGridColumns";
import { Message } from "@/Presentation/ModelComponents/Message/Message";
import { PageLoader } from "@/Presentation/ModelComponents/PageLoader/PageLoader";
import { NotFoundPage } from "@/Presentation/Pages/NotFound/NotFoundPage";
import { ScreenPage } from "@/Presentation/Pages/Shared/ScreenPage";
import { renderRegisteredScreen } from "./ScreenRegistry";

/** Revalidate history state against the current user's granted grid and its server-owned editor route. */
export function DataGridRecordRouteHost({ menu, action, record }: {
    readonly menu: MenuNode; readonly action: MenuAction; readonly record: DataGridRecordContext;
}): React.JSX.Element
{
    const location = useLocation();
    const route = resolveMenuActionRoute(action.route);
    const code = route.kind === "data-grid" ? route.configCode : null;
    const { initialized: metadata } = useDataGridInitialization(code);
    if (code === null) return <NotFoundPage />;
    if (metadata.isPending) return <PageLoader label="Loading record editor" />;
    if (metadata.isError) return <ScreenPage menu={menu}><Message severity="error">The record editor could not be opened.</Message></ScreenPage>;
    if (!metadata.data.configuration.columns.some(field => parseDataGridColumn(field).command === "edit")) return <NotFoundPage />;
    const target = dataGridRecordTarget(metadata.data.configuration.editRoute, record.key);
    if (target === null || !matchesDataGridRecordTarget(target, location.pathname, location.search)) return <NotFoundPage />;
    const screen = renderRegisteredScreen({ menu, record: { key: record.key, actionCode: action.code } });
    if (screen === null) return <ScreenPage menu={menu}><NotFoundPage compact /></ScreenPage>;
    return <Suspense fallback={<PageLoader label="Loading record editor" />}>
        {screen}
    </Suspense>;
}
