import { useLocation, useNavigate } from "react-router-dom";
import { dataGridRecordContext } from "@/Application/Navigation/DataGridRecordRoute";
import { findMenuActionRouteMatch, getMenuActionNavigationTarget, resolveMenuActionRoute } from "@/Application/Navigation/Index";
import { getDefaultMenuAction, isAuthorizedMenuAction, type MenuAction, type MenuNode } from "@/Domain/Navigation/Index";
import { renderDatabaseIcon } from "@/Presentation/ModelComponents/DatabaseIcon/DatabaseIcon";
import { ScreenHeading } from "@/Presentation/ModelComponents/ScreenHeading/ScreenHeading";
import { ScreenPageFrame } from "./ScreenPageFrame";
import { getActionHeading } from "./ScreenHeadingText";
import { NotFoundPage } from "@/Presentation/Pages/NotFound/NotFoundPage";

export interface ScreenPageProps
{
    readonly description?: string;
    readonly menu: MenuNode;
    readonly className?: string;
    /** Compiled screens render here instead of the default 404/placeholder body. */
    readonly children?: React.ReactNode;
    /** Optional selection for record routes that do not match their action's original URL. */
    readonly activeActionCode?: string | null;
    /** Optional screen title shown in the toolbar's free left-hand space. */
    readonly heading?: React.ReactNode;
}

interface ScreenBodyProps
{
    readonly description?: string;
    readonly action: MenuAction | null;
    readonly notFound: boolean;
}

function ScreenBody({ description, action, notFound }: ScreenBodyProps): React.JSX.Element
{
    if (notFound) return <NotFoundPage compact />;
    return <>
        {description ? <p className="screen-page__description">{description}</p> : null}
        {action === null ? <div className="screen-page__empty">
            <strong>Select an action from the toolbar.</strong>
            <span>Only actions granted by Login/Branch/Menu are available above.</span>
        </div> : <div className="screen-page__mode">
            <span>Current action</span><strong>{action.name}</strong>
        </div>}
    </>;
}

function getScreenAction(menu: MenuNode, pathname: string, search: string): MenuAction | null
{
    const matched = findMenuActionRouteMatch([ menu ], pathname, search)?.action;
    if (matched) return matched;
    const missingCode = new URLSearchParams(search).get("__action404");
    if (missingCode) return menu.actions.find((action) => action.code === missingCode) ?? null;
    return /^\/menu\/[^/]+\/?$/iu.test(pathname) ? getDefaultMenuAction(menu) : null;
}

/** Shared leaf-menu page frame with the permission-aware common Toolbar. */
export function ScreenPage({ description, menu, className, children, activeActionCode, heading }: ScreenPageProps): React.JSX.Element
{
    const location = useLocation();
    const navigate = useNavigate();
    const missingActionCode = new URLSearchParams(location.search).get("__action404");
    const isMenuCodeRoute = /^\/menu\/[^/]+\/?$/iu.test(location.pathname);
    const displayedAction = getScreenAction(menu, location.pathname, location.search);
    const showNotFound = missingActionCode !== null || !isMenuCodeRoute;
    const activeCode = activeActionCode === undefined ? displayedAction?.code ?? null : activeActionCode;
    const activeAction = menu.actions.find((action) => action.code === activeCode) ?? null;
    const title = getActionHeading(menu, activeAction);

    const handleAction = (action: MenuAction): void =>
    {
        if (!isAuthorizedMenuAction(menu, action))
        {
            return;
        }

        const resolution = resolveMenuActionRoute(action.route);
        const target = getMenuActionNavigationTarget(resolution);
        if (target !== null)
        {
            navigate(target);
            return;
        }

        navigate(`/menu/${encodeURIComponent(menu.code)}?__action404=${encodeURIComponent(action.code)}`);
    };

    // Only a record opened from this menu's grid has a grid to return to.
    const context = dataGridRecordContext(location.state);
    const record = context?.menuCode === menu.code ? context : null;
    const gridAction = menu.actions.find((action) => action.code === record?.actionCode);

    return <ScreenPageFrame actions={menu.actions} className={className}
            activeActionCode={activeCode}
            heading={heading ?? <ScreenHeading title={title.title} subtitle={title.subtitle} icon={renderDatabaseIcon(menu.icon, activeAction?.icon)} />}
            onAction={handleAction}
            onBack={record && gridAction ? () => handleAction(gridAction) : undefined}>
        {children === undefined
            ? <ScreenBody notFound={showNotFound} description={menu.description ?? description} action={displayedAction} />
            : children}
    </ScreenPageFrame>;
}
