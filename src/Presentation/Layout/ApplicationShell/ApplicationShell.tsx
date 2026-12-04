import { Drawer } from "antd";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuthentication, useBrandSettings, useSwitchBranch } from "@/Application/Authentication/Index";
import { useHomeData } from "@/Application/Home/UseHomeData";
import { findMenuActionRouteMatch, useMenus, useOpenMenu } from "@/Application/Navigation/Index";
import { dataGridRecordContext } from "@/Application/Navigation/DataGridRecordRoute";
import { useLoadingTransition } from "@/Application/Navigation/UseLoadingTransition";
import type { AuthenticationSession } from "@/Domain/Authentication/Index";
import type { HomeTenant } from "@/Infrastructure/Home/HomeService";
import { findMenuByCode, type MenuNode } from "@/Domain/Navigation/Index";
import { Message, PageLoader } from "@/Presentation/ModelComponents/AppControls";
import { ApplicationFooter } from "@/Presentation/Layout/ApplicationFooter/ApplicationFooter";
import { ApplicationHeader } from "@/Presentation/Layout/ApplicationHeader/ApplicationHeader";
import { ApplicationSidebar } from "@/Presentation/Layout/ApplicationSidebar/ApplicationSidebar";
import "./ApplicationShell.css";

const NonMenuPageTitles: Readonly<Record<string, string>> = {
    "/change-password": "Change password",
    "/profile": "Profile",
    "/favorite-menus": "Favorite Menus",
    "/preferences": "Preferences",
    "/login-activity": "Login Activity",
    "/help": "Help",
    "/support": "Support",
    "/about": "About",
};

function getMenuCodeFromPath(pathname: string): string | null
{
    const match = /^\/menu\/([^/]+)\/?$/iu.exec(pathname);
    return match?.[1] ? decodeURIComponent(match[1]) : null;
}

function useIsMobile(): boolean
{
    const query = "(max-width: 900px)";
    const [ mobile, setMobile ] = useState(() => globalThis.matchMedia?.(query).matches ?? false);

    useEffect(() =>
    {
        const media = globalThis.matchMedia?.(query);
        if (media === undefined)
        {
            return undefined;
        }

        const update = (): void => setMobile(media.matches);
        update();
        media.addEventListener("change", update);
        return (): void => media.removeEventListener("change", update);
    }, []);

    return mobile;
}

interface ApplicationShellContentProps
{
    readonly logout: () => void;
    readonly menus: readonly MenuNode[];
    readonly session: AuthenticationSession;
    readonly tenant: HomeTenant | null;
}

function ApplicationShellContent({ logout, menus, session, tenant }: ApplicationShellContentProps): React.JSX.Element
{
    const brand = useBrandSettings();
    const switchBranch = useSwitchBranch();
    const navigate = useNavigate();
    const startNavigation = useLoadingTransition();
    const location = useLocation();
    const isMobile = useIsMobile();
    const [ compact, setCompact ] = useState(false);
    const [ mobileMenuOpen, setMobileMenuOpen ] = useState(false);
    const openMenu = useOpenMenu(menus);
    const routeMatch = useMemo(
        () => findMenuActionRouteMatch(menus, location.pathname, location.search),
        [ location.pathname, location.search, menus ],
    );
    const activeMenuCode = getMenuCodeFromPath(location.pathname) ?? routeMatch?.menu.code
        ?? dataGridRecordContext(location.state)?.menuCode ?? null;
    const activeMenu = useMemo(() => findMenuByCode(menus, activeMenuCode), [ activeMenuCode, menus ]);
    const pageTitle = activeMenu?.name ?? NonMenuPageTitles[location.pathname] ?? "Home";

    const closeMobileMenu = useCallback((): void => setMobileMenuOpen(false), []);
    const toggleMenu = (): void =>
    {
        if (isMobile)
        {
            setMobileMenuOpen((open) => !open);
            return;
        }
        setCompact((collapsed) => !collapsed);
    };
    const navigateMenu = useCallback((menuCode: string): void =>
    {
        openMenu(menuCode);
        closeMobileMenu();
    }, [ closeMobileMenu, openMenu ]);

    const branchChange = useCallback((branchCode: number): void =>
    {
        void switchBranch.mutateAsync(branchCode)
            .then((): void => { void navigate("/", { replace: true }); })
            .catch((): void => undefined);
    }, [ navigate, switchBranch ]);

    const sidebar = (
        <ApplicationSidebar
            activeMenuCode={activeMenuCode}
            compact={!isMobile && compact}
            menus={menus}
            tenant={tenant}
            {...(isMobile ? { onClose: closeMobileMenu } : {})}
            onNavigate={navigateMenu}
        />
    );

    return (
        <div className="application-shell">
            {isMobile ? (
                <Drawer
                    aria-label="Navigation"
                    closable={false}
                    open={mobileMenuOpen}
                    placement="left"
                    size="min(var(--app-sidebar-width), 100vw)"
                    styles={{ body: { padding: 0 } }}
                    onClose={closeMobileMenu}
                >
                    {sidebar}
                </Drawer>
            ) : (
                <aside className={compact ? "application-shell__sidebar application-shell__sidebar--compact" : "application-shell__sidebar"}>
                    {sidebar}
                </aside>
            )}
            <div className="application-shell__main">
                <ApplicationHeader
                    branches={session.branches}
                    currentBranchCode={session.branchCode}
                    displayName={session.displayName}
                    profilePicture={session.profilePicture}
                    pageTitle={pageTitle}
                    switchingBranch={switchBranch.isPending}
                    navigationExpanded={isMobile ? mobileMenuOpen : !compact}
                    onBranchChange={branchChange}
                    onLogout={logout}
                    onNavigateHome={(): void =>
                    {
                        closeMobileMenu();
                        startNavigation(() => { void navigate("/"); });
                    }}
                    onNavigateAccount={(path): void =>
                    {
                        startNavigation(() => { void navigate(path); });
                    }}
                    onToggleNavigation={toggleMenu}
                />
                {switchBranch.isError ? <div className="application-shell__message"><Message severity="error">{switchBranch.error.message}</Message></div> : null}
                <main className="application-shell__content">
                    <Outlet />
                </main>
                <ApplicationFooter brand={brand.data} />
            </div>
        </div>
    );
}

/** Hosts the authenticated Header, Sidebar, content outlet and Footer. */
export function ApplicationShell(): React.JSX.Element
{
    const authentication = useAuthentication();
    const menus = useMenus();
    const location = useLocation();
    // Fetch branch-scoped Home data alongside menus, not after menus finish.
    // Home/Initialize always loads because it carries tenant branding for the sidebar;
    // Home/Activity loads only on the Home route. HomePage reuses these queries.
    const home = useHomeData(location.pathname === "/");
    const session = authentication.session;

    if (menus.isPending || session === null)
    {
        return <PageLoader label="Loading application" />;
    }

    if (menus.isError)
    {
        return (
            <main className="app-startup">
                <section className="app-startup__card">
                    <h1>{"Menus unavailable"}</h1>
                    <Message severity="error">{menus.error.message}</Message>
                </section>
            </main>
        );
    }

    return <ApplicationShellContent logout={authentication.logout} menus={menus.data} session={session} tenant={home.summary.data?.tenant ?? null} />;
}
