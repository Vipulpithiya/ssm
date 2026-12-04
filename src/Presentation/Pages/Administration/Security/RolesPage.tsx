import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useLocation } from "react-router-dom";
import { useAuthentication } from "@/Application/Authentication/Index";
import { useMenus } from "@/Application/Navigation/Index";
import { getMenuActionNavigationTarget, resolveMenuActionRoute } from "@/Application/Navigation/MenuActionRoute";
import { useSecuritySessionScope } from "@/Application/Security/SecuritySessionScope";
import { integerRecordKey } from "@/Domain/DataGrid/DataGridColumns";
import type { RolePermissionRow } from "@/Domain/Roles/RolePermissions";
import { roleService } from "@/Infrastructure/Roles/RoleService";
import { renderDatabaseIcon } from "@/Presentation/ModelComponents/DatabaseIcon/DatabaseIcon";
import { Message } from "@/Presentation/ModelComponents/Message/Message";
import { PageLoader } from "@/Presentation/ModelComponents/PageLoader/PageLoader";
import { ScreenHeading } from "@/Presentation/ModelComponents/ScreenHeading/ScreenHeading";
import type { MenuScreenProps } from "@/Presentation/Pages/Shared/MenuScreenProps";
import { ScreenPage } from "@/Presentation/Pages/Shared/ScreenPage";
import { singularMenuName } from "@/Presentation/Pages/Shared/ScreenHeadingText";
import { RolePermissionsEditor } from "./RolePermissionsEditor";
import "./RolesPage.css";

const emptyPermissions: readonly RolePermissionRow[] = [];

function RoleRecord({ branch, code, readOnly }: {
    readonly branch: number;
    readonly code: number;
    readonly readOnly: boolean;
}): React.JSX.Element
{
    const menus = useMenus();
    const scope = useSecuritySessionScope();
    const newRole = useMemo(() => ({ Role_Code: 0, Role_Name: "", Role_Description: "", Role_Is_Active: true, Role_Branch_Code: branch }), [ branch ]);
    const details = useQuery({
        queryKey: [ "role-permissions", scope, branch, code ],
        queryFn: ({ signal }) => roleService.details(code, branch, signal),
        enabled: code > 0 && branch > 0,
        retry: false,
    });

    if (menus.isPending || (code > 0 && details.isPending)) return <PageLoader label="Loading role information…" />;
    if (menus.isError || details.isError) return <div className="roles-editor__messages">
        <Message severity="error">{(menus.error ?? details.error)?.message}</Message>
    </div>;

    const role = code === 0 ? newRole : details.data!.role;
    const permissions = code === 0 ? emptyPermissions : details.data!.permissions;
    return <RolePermissionsEditor key={[ scope, branch, code, readOnly ].join(":")} branch={branch}
        role={role} permissions={permissions} menus={menus.data} readOnly={readOnly} />;
}

function resolveRoleForm({ menu, record }: MenuScreenProps, { pathname, search }: { readonly pathname: string; readonly search: string })
{
    const params = new URLSearchParams(search);
    const rawKey = record?.key ?? params.get("QString1");
    const key = integerRecordKey(rawKey);
    const code = record === undefined && rawKey === "0" ? 0 : key === null ? null : Number(key);
    const newAction = menu.actions.find((action) => {
        const route = resolveMenuActionRoute(action.route);
        return route.kind === "page" && route.mode === "new";
    });
    const newPath = newAction ? getMenuActionNavigationTarget(resolveMenuActionRoute(newAction.route)) : null;
    const matchesForm = record !== undefined || (newPath !== null &&
        new URL(newPath, "https://utclsdm.invalid").pathname.toLowerCase() === pathname.toLowerCase());
    const recordMode = record === undefined && params.get("__view") === "1" ? "view" : "edit";
    const mode = matchesForm && code !== null ? (code === 0 ? "new" : recordMode) : null;
    const action = mode === "new" ? newAction : menu.actions.find((candidate) => {
        if (mode === null || resolveMenuActionRoute(candidate.route).kind !== "data-grid") return false;
        return record ? candidate.code === record.actionCode : candidate.name.trim().toLowerCase() === mode;
    });
    return { mode, code, action };
}

/** Displays the same form for new, edited and read-only role records. */
export function RolesPage(props: MenuScreenProps): React.JSX.Element
{
    const { menu } = props;
    const location = useLocation();
    const branch = useAuthentication().session?.branchCode ?? 0;
    const { mode, code, action } = resolveRoleForm(props, location);
    const verb = mode === "new" ? "Create" : action?.name.trim();
    const title = verb ? [ verb, singularMenuName(menu.name) ].join(" ") : menu.name;
    const icon = renderDatabaseIcon(menu.icon, action?.icon);

    return <ScreenPage menu={menu} className="screen-page--role-form" activeActionCode={action?.code ?? null}
        heading={<ScreenHeading title={title} icon={icon} />}>
        <section className="roles-editor" aria-label="Role form">
            {mode === null || code === null ? <Message severity="warning">The requested Role screen could not be found.</Message>
                : !action ? <Message severity="warning">You do not have permission to open this Role action.</Message>
                    : <RoleRecord branch={branch} code={code} readOnly={mode === "view"} />}
        </section>
    </ScreenPage>;
}
