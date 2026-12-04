import { Suspense } from "react";
import { Navigate, useLocation, useParams } from "react-router-dom";
import { getMenuActionNavigationTarget, resolveMenuActionRoute, useMenus } from "@/Application/Navigation/Index";
import { findMenuByCode, getDefaultMenuAction } from "@/Domain/Navigation/Index";
import { Message, PageLoader } from "@/Presentation/ModelComponents/AppControls";
import { NotFoundPage } from "@/Presentation/Pages/NotFound/NotFoundPage";
import { ScreenPage } from "@/Presentation/Pages/Shared/ScreenPage";
import { renderRegisteredScreen } from "./ScreenRegistry";

/** Resolves only an authorized server-returned Menu_Code to a compiled React screen. */
export function MenuScreenHost(): React.JSX.Element
{
    const { menuCode } = useParams<{ menuCode: string }>();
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

    const menu = findMenuByCode(menus.data, menuCode);
    if (menu === null || !menu.isLastLevel)
    {
        return <NotFoundPage />;
    }

    if (!location.search)
    {
        const defaultAction = getDefaultMenuAction(menu);
        if (defaultAction !== null)
        {
            const target = getMenuActionNavigationTarget(resolveMenuActionRoute(defaultAction.route));
            return target === null
                ? <Navigate replace to={`/menu/${encodeURIComponent(menu.code)}?__action404=${encodeURIComponent(defaultAction.code)}`} />
                : <Navigate replace to={target} />;
        }
    }

    const screen = renderRegisteredScreen({ menu });
    if (screen === null) return <ScreenPage menu={menu}><NotFoundPage compact /></ScreenPage>;

    return (
        <Suspense fallback={<PageLoader label="Loading screen" />}>
            {screen}
        </Suspense>
    );
}
