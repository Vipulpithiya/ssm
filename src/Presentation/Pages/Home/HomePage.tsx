import { useEffect, useState } from "react";
import { useAuthentication } from "@/Application/Authentication/Index";
import { useHomeColors, useHomeData, useHomeQuotes } from "@/Application/Home/Index";
import { useMenus, useOpenMenu } from "@/Application/Navigation/Index";
import type { AuthenticationSession } from "@/Domain/Authentication/Index";
import { findMenuByCode } from "@/Domain/Navigation/Index";
import type { HomeActivity, HomeShortcut, HomeSummary } from "@/Infrastructure/Home/HomeService";
import { Button } from "@/Presentation/ModelComponents/Button/Button";
import { DatabaseIcon } from "@/Presentation/ModelComponents/DatabaseIcon/DatabaseIcon";
import { Message } from "@/Presentation/ModelComponents/Message/Message";
import { getProfilePictureUrl } from "@/Presentation/Utils/ProfileImage";
import { formatRecentTime } from "@/Presentation/Utils/RelativeTime";
import "./HomePage.css";

/* -------------------------------------------------------------------------- */
/*                                 SVG ICONS                                  */
/* -------------------------------------------------------------------------- */

function MailIcon(): React.JSX.Element
{
    return (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect width="20" height="16" x="2" y="4" rx="3" />
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
        </svg>
    );
}

function PhoneIcon(): React.JSX.Element
{
    return (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
        </svg>
    );
}

function BuildingIcon(): React.JSX.Element
{
    return (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />
            <path d="M6 12H4a2 2 0 0 0-2 2v8h4" />
            <path d="M18 9h2a2 2 0 0 1 2 2v11h-4" />
            <path d="M10 6h4" />
            <path d="M10 10h4" />
            <path d="M10 14h4" />
            <path d="M10 18h4" />
        </svg>
    );
}

function IdBadgeIcon(): React.JSX.Element
{
    return (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect width="18" height="14" x="3" y="6" rx="2" />
            <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            <circle cx="9" cy="13" r="2" />
            <path d="M14 12h3" />
            <path d="M14 15h2" />
        </svg>
    );
}

function ClockIcon(): React.JSX.Element
{
    return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
        </svg>
    );
}

function LockIcon(): React.JSX.Element
{
    return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
    );
}

function StarIcon(): React.JSX.Element
{
    return (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
    );
}

function HistoryIcon(): React.JSX.Element
{
    return (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
            <path d="M12 7v5l4 2" />
        </svg>
    );
}

function ChevronRightIcon(): React.JSX.Element
{
    return (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m9 18 6-6-6-6" />
        </svg>
    );
}

function InvoiceIcon(): React.JSX.Element
{
    return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <polyline points="10 9 9 9 8 9" />
        </svg>
    );
}

function UserIcon(): React.JSX.Element
{
    return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
        </svg>
    );
}

function PackageIcon(): React.JSX.Element
{
    return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m16.5 9.4-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            <polyline points="3.29 7 12 12 20.71 7" />
            <line x1="12" y1="22" x2="12" y2="12" />
        </svg>
    );
}

function ChartIcon(): React.JSX.Element
{
    return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="20" x2="18" y2="10" />
            <line x1="12" y1="20" x2="12" y2="4" />
            <line x1="6" y1="20" x2="6" y2="14" />
            <line x1="2" y1="20" x2="22" y2="20" />
        </svg>
    );
}

function CartIcon(): React.JSX.Element
{
    return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="8" cy="21" r="1" />
            <circle cx="19" cy="21" r="1" />
            <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
        </svg>
    );
}

function UsersGroupIcon(): React.JSX.Element
{
    return (
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
    );
}

/* -------------------------------------------------------------------------- */
/*                               HELPER UTILS                                 */
/* -------------------------------------------------------------------------- */

type IconType = "invoice" | "customer" | "stock" | "reports" | "purchase" | "item" | "supplier";

function resolveMenuIconType(name: string, path?: string | null): IconType
{
    const text = `${name} ${path || ""}`.toLowerCase();
    if (/purchase|order|cart|po/u.test(text)) return "purchase";
    if (/customer|client/u.test(text)) return "customer";
    if (/supplier|vendor|department|hr|payroll|user|staff|people/u.test(text)) return "supplier";
    if (/report|sales|chart|analytics/u.test(text)) return "reports";
    if (/stock|inventory|uom|unit|product|item|warehouse/u.test(text)) return "stock";
    if (/invoice|bill|bank|cash|payment|finance|tax/u.test(text)) return "invoice";
    return "stock";
}

function resolveIcon(type: IconType): React.JSX.Element
{
    switch (type)
    {
        case "invoice":
            return <InvoiceIcon />;
        case "customer":
            return <UserIcon />;
        case "stock":
            return <PackageIcon />;
        case "reports":
            return <ChartIcon />;
        case "purchase":
            return <CartIcon />;
        case "item":
            return <PackageIcon />;
        case "supplier":
            return <UsersGroupIcon />;
        default:
            return <InvoiceIcon />;
    }
}

function calculateDaysAgo(dateString?: string | null): string
{
    if (!dateString) return "—";
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return "—";
    const diffMs = Date.now() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? `${diffDays} days ago` : "Today";
}

function formatDisplayDateTime(dateString?: string | null): string
{
    if (!dateString) return "—";
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return "—";

    const day = date.getDate().toString().padStart(2, "0");
    const months = [ "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec" ];
    const month = months[date.getMonth()];
    const year = date.getFullYear();

    let hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, "0");
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;

    return `${day}-${month}-${year} ${hours.toString().padStart(2, "0")}:${minutes} ${ampm}`;
}

function parseDeviceSummary(userAgent?: string | null): string | null
{
    if (!userAgent) return null;
    const isWindows = /windows/iu.test(userAgent);
    const isMac = /macintosh|mac os/iu.test(userAgent);
    const isAndroid = /android/iu.test(userAgent);
    const isIos = /iphone|ipad|ipod/iu.test(userAgent);
    const isLinux = /linux/iu.test(userAgent) && !isAndroid;

    const os = isWindows ? "Windows" : isMac ? "macOS" : isAndroid ? "Android" : isIos ? "iOS" : isLinux ? "Linux" : "";
    const isEdge = /edg/iu.test(userAgent);
    const isChrome = /chrome|crios/iu.test(userAgent) && !isEdge;
    const isFirefox = /firefox|fxios/iu.test(userAgent);
    const isSafari = /safari/iu.test(userAgent) && !isChrome;

    const browser = isEdge ? "Edge" : isChrome ? "Chrome" : isFirefox ? "Firefox" : isSafari ? "Safari" : "";
    const parts = [ os, browser ].filter(Boolean);
    return parts.length > 0 ? parts.join(" / ") : null;
}

/* -------------------------------------------------------------------------- */
/*                               HOME DASHBOARD                               */
/* -------------------------------------------------------------------------- */

function HomeQuickInfo({ summary, session }: {
    readonly summary?: HomeSummary;
    readonly session: AuthenticationSession | null;
}): React.JSX.Element
{
    const branchName = session?.branches.find((branch) => branch.branchCode === session.branchCode)?.branchName;
    const boxes = [
        { key: "email", label: "Email", value: summary?.email || "—", tone: "primary", icon: <MailIcon /> },
        { key: "mobile", label: "Mobile", value: summary?.mobile || "—", tone: "success", icon: <PhoneIcon /> },
        { key: "branch", label: "Current Branch", value: branchName || "—", tone: "warning", icon: <BuildingIcon /> },
        { key: "employee", label: "Employee Code", value: summary?.employeeCode || session?.employeeCode || "—", tone: "danger", icon: <IdBadgeIcon /> },
    ];
    return <div className="home-dashboard__stat-grid">
        {boxes.map((box) => (
            <article key={box.key} className={`home-dashboard__stat-card home-dashboard__stat-card--${box.tone}`}>
                <div className="home-dashboard__stat-icon">{box.icon}</div>
                <div className="home-dashboard__stat-body">
                    <span className="home-dashboard__stat-label">{box.label}</span>
                    <strong className="home-dashboard__stat-value" title={box.value}>{box.value}</strong>
                </div>
            </article>
        ))}
    </div>;
}

function HomeSecurity({ previousLogin, passwordChangedAt, pending, failed }: {
    readonly previousLogin: HomeActivity["previousLogin"] | undefined;
    readonly passwordChangedAt?: string | null;
    readonly pending: boolean;
    readonly failed: boolean;
}): React.JSX.Element
{
    const device = parseDeviceSummary(previousLogin?.device);
    const lastLoginDetails = [
        previousLogin?.ip ? `From ${previousLogin.ip}` : "",
        device ? `(${device})` : "",
        previousLogin?.location ? `• ${previousLogin.location}` : "",
    ].filter(Boolean).join(" ") || "—";

    return <div className="home-dashboard__security-grid">
        <article className="home-dashboard__security-card home-dashboard__security-card--info">
            <div className="home-dashboard__security-icon"><ClockIcon /></div>
            <div className="home-dashboard__security-body">
                <span className="home-dashboard__security-label">Last Login</span>
                {pending ? <p className="home-dashboard__security-desc">Loading login activity...</p>
                    : failed ? <p className="home-dashboard__security-desc">Login activity is temporarily unavailable.</p>
                        : <>
                            <strong className="home-dashboard__security-title">{formatDisplayDateTime(previousLogin?.at)}</strong>
                            <p className="home-dashboard__security-desc">{lastLoginDetails}</p>
                        </>}
            </div>
        </article>
        <article className="home-dashboard__security-card home-dashboard__security-card--navy">
            <div className="home-dashboard__security-icon"><LockIcon /></div>
            <div className="home-dashboard__security-body">
                <span className="home-dashboard__security-label">Last Password Changed</span>
                <strong className="home-dashboard__security-title">{formatDisplayDateTime(passwordChangedAt)}</strong>
                <p className="home-dashboard__security-desc">{calculateDaysAgo(passwordChangedAt)}</p>
            </div>
        </article>
    </div>;
}

const FavoriteMenuPanel = { heading: "Favourite Menus", tone: "warning", icon: <StarIcon />, label: "favorite menus", empty: "No favorite menus added yet.", colorOffset: 8 };
const RecentMenuPanel = { heading: "Recent Open Menus", tone: "primary", icon: <HistoryIcon />, label: "recent menus", empty: "No recent menus opened yet.", colorOffset: 16 };

function HomeMenuPanel({ recent = false, items, pending, failed = false, onOpen }: {
    readonly recent?: boolean;
    readonly items: readonly HomeShortcut[];
    readonly pending: boolean;
    readonly failed?: boolean;
    readonly onOpen: (code: string) => void;
}): React.JSX.Element
{
    const { getColor } = useHomeColors();
    const [ showAll, setShowAll ] = useState(false);
    const [ now, setNow ] = useState(() => Date.now());
    const refreshTimes = recent && items.length > 0;

    useEffect(() =>
    {
        if (!refreshTimes) return;
        const timer = globalThis.setInterval(() => setNow(Date.now()), 60_000);
        return (): void => globalThis.clearInterval(timer);
    }, [ refreshTimes ]);

    const panel = recent ? RecentMenuPanel : FavoriteMenuPanel;
    const emptyMessage = failed ? "Recent menus are temporarily unavailable." : panel.empty;
    const displayTime = recent ? now : undefined;

    return <section className={`home-dashboard__menu-panel home-dashboard__menu-panel--${panel.tone}`}>
        <div className="home-dashboard__panel-header">
            <div className="home-dashboard__panel-title-wrap">
                <span className="home-dashboard__panel-icon">{panel.icon}</span>
                <h2 className="home-dashboard__panel-title">{panel.heading}</h2>
                {items.length > 0 ? <span className="home-dashboard__panel-badge">{items.length}</span> : null}
            </div>
            {items.length > 5 ? <Button variant="text" size="small" className="home-dashboard__view-all-btn"
                onClick={() => setShowAll((current) => !current)}>{showAll ? "Show Less" : "View All"}</Button> : null}
        </div>

        <div className="home-dashboard__menu-list">
            {pending ? <p className="home-dashboard__loading-text">{`Loading ${panel.label}...`}</p>
                : failed || items.length === 0 ? <p className="home-dashboard__empty-text">{emptyMessage}</p>
                    : (showAll ? items : items.slice(0, 5)).map((item, index) =>
                    {
                        const color = getColor(index + panel.colorOffset);
                        return <HomeMenuItem key={item.code} item={item} color={color} now={displayTime} onOpen={onOpen} />;
                    })}
        </div>
    </section>;
}

function HomeMenuItem({ item, color, now, onOpen }: {
    readonly item: HomeShortcut;
    readonly color: { readonly background: string; readonly foreground: string };
    readonly now?: number;
    readonly onOpen: (code: string) => void;
}): React.JSX.Element
{
    return <Button variant="text" className="home-dashboard__menu-item" onClick={() => onOpen(item.code)}>
        <span className="home-dashboard__item-icon-box" style={{ backgroundColor: color.background, color: color.foreground }}>
            {item.icon ? <DatabaseIcon name={item.icon} /> : resolveIcon(resolveMenuIconType(item.name, item.path))}
        </span>
        <span className="home-dashboard__item-info">
            <strong className="home-dashboard__item-name">{item.name}</strong>
            <small className="home-dashboard__item-sub">{item.path || "Direct Access"}</small>
        </span>
        {now !== undefined && item.lastOpened ? <time className="home-dashboard__item-time">{formatRecentTime(item.lastOpened, now)}</time> : null}
        <span className="home-dashboard__item-go" aria-hidden="true"><ChevronRightIcon /></span>
    </Button>;
}

export function HomePage(): React.JSX.Element
{
    const { session } = useAuthentication();
    const menus = useMenus();
    const home = useHomeData();
    const openMenu = useOpenMenu(menus.data ?? []);
    const { quote, greetingSubtitle } = useHomeQuotes();
    const summary = home.summary.data;
    const activity = home.activity.data;
    const greeting = summary?.greeting || "Good Morning";
    const userName = summary?.name || session?.displayName || "User";
    const picture = summary?.profilePicture || session?.profilePicture;
    const avatarUrl = picture ? getProfilePictureUrl(picture) : null;

    const openAuthorizedMenu = (code: string): void =>
    {
        if (menus.data && findMenuByCode(menus.data, code)?.isLastLevel) openMenu(code);
    };

    return <section className="home-dashboard">
        {home.summary.isError ? <Message severity="warning">
            {"Some Home information is temporarily unavailable. You can still use your workspace."}
        </Message> : null}

        <header className="home-dashboard__hero">
            <div className="home-dashboard__hero-user">
                <div className="home-dashboard__avatar-wrap">
                    {avatarUrl ? <img src={avatarUrl} alt={userName} className="home-dashboard__avatar-img" />
                        : <div className="home-dashboard__avatar-placeholder"><UserIcon /></div>}
                    <span className="home-dashboard__avatar-status" title="Active" aria-label="Online status" />
                </div>
                <div className="home-dashboard__hero-copy">
                    <h1 className="home-dashboard__hero-title">{greeting} <br /><strong>{userName}</strong></h1>
                    <p className="home-dashboard__hero-subtitle">{greetingSubtitle}</p>
                </div>
            </div>
            <div className="home-dashboard__hero-quote">
                <span className="home-dashboard__hero-quote-mark" aria-hidden="true">{"“"}</span>
                <blockquote>{quote}</blockquote>
            </div>
        </header>

        <HomeQuickInfo summary={summary} session={session} />
        <HomeSecurity previousLogin={activity?.previousLogin} passwordChangedAt={summary?.passwordChangedAt || session?.passwordChangedAt}
            pending={home.activity.isPending} failed={home.activity.isError} />

        <div className="home-dashboard__menus-grid">
            <HomeMenuPanel items={summary?.favorites ?? []} pending={home.summary.isPending} onOpen={openAuthorizedMenu} />
            <HomeMenuPanel recent items={activity?.recents ?? []} pending={home.activity.isPending} failed={home.activity.isError} onOpen={openAuthorizedMenu} />
        </div>
    </section>;
}
