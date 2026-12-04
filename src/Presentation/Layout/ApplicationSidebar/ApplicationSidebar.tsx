import { CloseOutlined } from "@ant-design/icons";
import { filterMenus, type MenuNode } from "@/Domain/Navigation/Index";
import { useDeferredValue, useMemo, useState } from "react";
import type { HomeTenant } from "@/Infrastructure/Home/HomeService";
import { Button } from "@/Presentation/ModelComponents/Button/Button";
import { NavigationMenu } from "@/Presentation/ModelComponents/NavigationMenu/NavigationMenu";
import { TextBox } from "@/Presentation/ModelComponents/TextBox/TextBox";
import { toImageDataUrl } from "@/Presentation/Utils/ImageDataUrl";
import "./ApplicationSidebar.css";

const DefaultBrandName = "UTCLSDM";
const DefaultBrandDescription = "Business Suite";

export interface ApplicationSidebarProps
{
    readonly activeMenuCode?: string | null;
    readonly compact?: boolean;
    readonly menus: readonly MenuNode[];
    /** Tenant branding from Home/Initialize `Tenant_Master_Image`; falls back to defaults while loading. */
    readonly tenant?: HomeTenant | null;
    readonly onClose?: () => void;
    readonly onNavigate: (menuCode: string) => void;
}

/** Common authenticated application sidebar content. */
export function ApplicationSidebar({ activeMenuCode, compact = false, menus, tenant = null, onClose, onNavigate }: ApplicationSidebarProps): React.JSX.Element
{
    const tenantName = tenant?.name ?? DefaultBrandName;
    const logoUrl = useMemo(() => toImageDataUrl(tenant?.logo ?? null), [ tenant?.logo ]);
    const [ failedLogo, setFailedLogo ] = useState<string | null>(null);
    const tenantLogo = logoUrl === failedLogo ? null : logoUrl;
    const [ search, setSearch ] = useState("");
    const filter = useDeferredValue(search);
    const searching = !compact && filter.trim().length > 0;
    const visibleMenus = useMemo(() => searching ? filterMenus(menus, filter) : menus, [ menus, filter, searching ]);
    const navigateFromMenu = (menuCode: string): void =>
    {
        setSearch("");
        onNavigate(menuCode);
    };

    return (
        <div className={compact ? "application-sidebar application-sidebar--compact" : "application-sidebar"}>
            <div className="application-sidebar__brand" title={tenantName}>
                {tenantLogo
                    ? <img className="application-sidebar__brand-logo" src={tenantLogo} alt={tenantName} onError={(): void => setFailedLogo(tenantLogo)} />
                    : <span className="application-sidebar__brand-mark" aria-hidden="true">{tenantName.charAt(0).toUpperCase()}</span>}
                <div className="application-sidebar__brand-copy">
                    <strong>{tenantName}</strong>
                    <small>{tenant?.description ?? DefaultBrandDescription}</small>
                </div>
                {onClose ? (
                    <Button ariaLabel="Close navigation" color="secondary" variant="text" icon={<CloseOutlined aria-hidden="true" />} onClick={onClose} />
                ) : null}
            </div>
            <div className="application-sidebar__navigation">
                {compact ? null : (
                    <div className="application-sidebar__search">
                        <TextBox hideLabel label="Search menu" maxLength={100} name="Menu_Search" value={search} onChange={setSearch} />
                    </div>
                )}
                {visibleMenus.length === 0 ? (
                    <p className="application-sidebar__empty" role="status">{"No menus match your search."}</p>
                ) : (
                    <NavigationMenu
                        key={searching ? "menu-search" : activeMenuCode ?? "no-active-menu"}
                        activeMenuCode={activeMenuCode}
                        compact={compact}
                        expandAll={searching}
                        menus={visibleMenus}
                        onNavigate={navigateFromMenu}
                    />
                )}
            </div>
        </div>
    );
}
