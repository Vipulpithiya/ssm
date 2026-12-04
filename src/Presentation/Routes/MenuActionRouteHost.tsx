import { Suspense } from "react";
import { useLocation } from "react-router-dom";
import { findMenuActionRouteMatch, useMenus } from "@/Application/Navigation/Index";
import { resolveMenuActionRoute } from "@/Application/Navigation/MenuActionRoute";
import { dataGridRecordContext } from "@/Application/Navigation/DataGridRecordRoute";
import { findMenuByCode } from "@/Domain/Navigation/Index";
import { Message, PageLoader } from "@/Presentation/ModelComponents/AppControls";
import { NotFoundPage } from "@/Presentation/Pages/NotFound/NotFoundPage";
import { DataGridActionPage } from "@/Presentation/Pages/Shared/DataGridActionPage";
import { ScreenPage } from "@/Presentation/Pages/Shared/ScreenPage";
import { renderRegisteredScreen } from "./ScreenRegistry";
import { DataGridRecordRouteHost } from "./DataGridRecordRouteHost";

/** Resolves an authorized Menu_Action_Route URL back to its owning compiled menu screen. */
export function MenuActionRouteHost(): React.JSX.Element
{
    const location = useLocation();
    const menus = useMenus();

    if (menus.isPending)
    {
        return <PageLoader label="Loading screen" />;
    }
    if (menus.isError)
    {
        return <Message severity="error">{menus.error.message}</Message>;
    }

    const record = dataGridRecordContext(location.state);
    if (record !== null)
    {
        const menu = findMenuByCode(menus.data, record.menuCode);
        const action = menu?.actions.find(item => item.code === record.actionCode);
        return menu?.isLastLevel && action ? <DataGridRecordRouteHost menu={menu} action={action} record={record} /> : <NotFoundPage />;
    }
    const match = findMenuActionRouteMatch(menus.data, location.pathname, location.search);
    const selectedAction = match?.action;
    const resolution = selectedAction ? resolveMenuActionRoute(selectedAction.route) : null;
    if (match?.menu.isLastLevel && selectedAction && resolution?.kind === "data-grid")
    {
        return <DataGridActionPage key={resolution.configCode} menu={match.menu} action={selectedAction}
            queryString={resolution.configCode} />;
    }
    if (match === null || !match.menu.isLastLevel)
    {
        return <NotFoundPage />;
    }
    const screen = renderRegisteredScreen({ menu: match.menu });
    if (screen === null) return <ScreenPage menu={match.menu}><NotFoundPage compact /></ScreenPage>;

    return (
        <Suspense fallback={<PageLoader label="Loading screen" />}>
            {screen}
        </Suspense>
    );
}
