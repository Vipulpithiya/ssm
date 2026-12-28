import {
    ApartmentOutlined, ClockCircleOutlined, DownOutlined, FullscreenExitOutlined, FullscreenOutlined, HomeOutlined,
    InfoCircleOutlined, KeyOutlined, LogoutOutlined, MenuFoldOutlined, MenuUnfoldOutlined, QuestionCircleOutlined,
    SettingOutlined, StarOutlined, ToolOutlined, UserOutlined,
} from "@ant-design/icons";
import { Avatar, Button, Dropdown, type MenuProps } from "antd";
import { useState } from "react";
import type { AuthenticationBranch } from "@/Domain/Authentication/Index";
import { Button as AppButton } from "@/Presentation/ModelComponents/Button/Button";
import { ThemeToggle } from "@/Presentation/ModelComponents/ThemeToggle/ThemeToggle";
import { getProfilePictureUrl } from "@/Presentation/Utils/ProfileImage";
import "./ApplicationHeader.css";

export interface ApplicationHeaderProps
{
    readonly branches: readonly AuthenticationBranch[];
    readonly currentBranchCode: number;
    readonly displayName: string;
    readonly profilePicture?: string | null;
    readonly pageTitle: string;
    readonly switchingBranch: boolean;
    readonly navigationExpanded: boolean;
    readonly onBranchChange: (branchCode: number) => void;
    readonly onLogout: () => void;
    readonly onNavigateHome: () => void;
    readonly onNavigateAccount: (path: string) => void;
    readonly onToggleNavigation: () => void;
}

const AccountItems: NonNullable<MenuProps["items"]> = [
    { key: "/profile", label: "Profile", icon: <UserOutlined aria-hidden="true" /> },
    { key: "/favorite-menus", label: "Favorite Menus", icon: <StarOutlined aria-hidden="true" /> },
    { key: "/change-password", label: "Change Password", icon: <KeyOutlined aria-hidden="true" /> },
    { key: "/preferences", label: "Preferences", icon: <SettingOutlined aria-hidden="true" /> },
    { key: "activity-divider", type: "divider" },
    { key: "/login-activity", label: "Login Activity", icon: <ClockCircleOutlined aria-hidden="true" /> },
    { key: "help-divider", type: "divider" },
    { key: "/help", label: "Help", icon: <QuestionCircleOutlined aria-hidden="true" /> },
    { key: "/support", label: "Support", icon: <ToolOutlined aria-hidden="true" /> },
    { key: "/about", label: "About", icon: <InfoCircleOutlined aria-hidden="true" /> },
    { key: "logout-divider", type: "divider" },
    { key: "logout", label: "Logout", icon: <LogoutOutlined aria-hidden="true" />, danger: true },
];

function toggleFullscreen(): void
{
    const change = document.fullscreenElement === null ? document.documentElement.requestFullscreen() : document.exitFullscreen();
    // The browser may refuse; the page then simply stays as it is.
    change.catch(() => undefined);
}

function getFullscreenItems(): NonNullable<MenuProps["items"]>
{
    if (!document.fullscreenEnabled) return [];
    const active = document.fullscreenElement !== null;
    return [
        {
            key: "fullscreen",
            icon: active ? <FullscreenExitOutlined aria-hidden="true" /> : <FullscreenOutlined aria-hidden="true" />,
            label: active ? "Exit full screen" : "Full screen",
        },
        { key: "fullscreen-divider", type: "divider" },
    ];
}

/** Common authenticated application header. */
export function ApplicationHeader(props: ApplicationHeaderProps): React.JSX.Element
{
    const currentBranch = props.branches.find((branch) => branch.branchCode === props.currentBranchCode) ?? props.branches[0];
    const canSwitchBranch = props.branches.length > 1;
    const [ openMenu, setOpenMenu ] = useState<"branch" | "account" | null>(null);
    const avatarUrl = props.profilePicture ? getProfilePictureUrl(props.profilePicture) : null;

    const changeMenu = (menu: "branch" | "account", open: boolean): void =>
    {
        setOpenMenu((current) => open ? menu : current === menu ? null : current);
    };

    const branchItems = props.branches.map((branch) => ({
        key: String(branch.branchCode),
        label: (
            <span className="application-header__dropdown-copy">
                <strong>{branch.branchName}</strong>
                {branch.tenantName ? <small>{branch.tenantName}</small> : null}
            </span>
        ),
        "aria-current": branch.branchCode === props.currentBranchCode ? ("true" as const) : undefined,
    }));

    return (
        <header className="application-header">
            <div className="application-header__content">
                <Button
                    aria-expanded={props.navigationExpanded}
                    aria-label="Toggle navigation"
                    className="application-header__icon-button"
                    icon={props.navigationExpanded ? <MenuFoldOutlined aria-hidden="true" /> : <MenuUnfoldOutlined aria-hidden="true" />}
                    title="Toggle navigation"
                    type="text"
                    onClick={props.onToggleNavigation}
                />

                <strong className="application-header__title">{props.pageTitle}</strong>
                <span className="application-header__spacer" />

                <Dropdown
                    autoFocus
                    destroyOnHidden
                    disabled={!canSwitchBranch || props.switchingBranch}
                    menu={{
                        "aria-label": "Available branches",
                        className: "application-header__branch-menu",
                        items: [ {
                            key: "branch-options",
                            type: "group",
                            label: <span className="application-header__dropdown-copy"><strong>{"Switch branch"}</strong><small>{`${props.branches.length} available`}</small></span>,
                            children: branchItems,
                        } ],
                        selectedKeys: [ String(props.currentBranchCode) ],
                        selectable: true,
                        onClick: ({ key }): void =>
                        {
                            const branchCode = Number(key);
                            if (branchCode !== props.currentBranchCode)
                            {
                                props.onBranchChange(branchCode);
                            }
                        },
                    }}
                    open={openMenu === "branch"}
                    placement="bottomRight"
                    trigger={[ "click" ]}
                    onOpenChange={(open): void => changeMenu("branch", open)}
                >
                    <Button
                        aria-expanded={openMenu === "branch"}
                        aria-haspopup={canSwitchBranch ? "menu" : undefined}
                        aria-label="Change current branch"
                        className="application-header__branch-trigger"
                        disabled={!canSwitchBranch || props.switchingBranch}
                        title={currentBranch?.branchName ?? "Current branch"}
                    >
                        <ApartmentOutlined className="application-header__branch-icon" aria-hidden="true" />
                        <span className="application-header__branch-copy">
                            <strong>{props.switchingBranch ? "Switching branch…" : currentBranch?.branchName ?? "—"}</strong>
                        </span>
                        {canSwitchBranch ? <DownOutlined className="application-header__chevron" aria-hidden="true" /> : null}
                    </Button>
                </Dropdown>

                <AppButton
                    ariaLabel="Go to Home"
                    className="application-header__icon-button"
                    color="secondary"
                    icon={<HomeOutlined aria-hidden="true" />}
                    title="Home"
                    variant="text"
                    onClick={(): void => { setOpenMenu(null); props.onNavigateHome(); }}
                />
                <ThemeToggle compact className="application-header__theme-toggle" />

                <Dropdown
                    autoFocus
                    destroyOnHidden
                    menu={{
                        "aria-label": "Account",
                        className: "application-header__account-menu",
                        items: [ {
                            key: "account-options",
                            type: "group",
                            label: (
                                <span className="application-header__dropdown-copy">
                                    <strong>{props.displayName}</strong>
                                    <small>{currentBranch?.branchName ?? ""}</small>
                                </span>
                            ),
                            children: [ ...getFullscreenItems(), ...AccountItems ],
                        } ],
                        onClick: ({ key }): void =>
                        {
                            if (key === "fullscreen")
                            {
                                toggleFullscreen();
                                return;
                            }
                            if (key === "logout")
                            {
                                props.onLogout();
                                return;
                            }
                            props.onNavigateAccount(key);
                        },
                    }}
                    open={openMenu === "account"}
                    placement="bottomRight"
                    trigger={[ "click" ]}
                    onOpenChange={(open): void => changeMenu("account", open)}
                >
                    <Button
                        aria-expanded={openMenu === "account"}
                        aria-haspopup="menu"
                        aria-label="Open account menu"
                        className="application-header__user-trigger"
                        title={props.displayName}
                    >
                        <Avatar aria-hidden="true" className="application-header__avatar" icon={<UserOutlined />} size={30} src={avatarUrl ?? undefined} />
                        <span className="application-header__user-name">{props.displayName}</span>
                    </Button>
                </Dropdown>
            </div>
        </header>
    );
}
