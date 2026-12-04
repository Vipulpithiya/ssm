import { apiClient, type ApiLoadingMode } from "@/Infrastructure/Api/Index";

interface HomeUserWire
{
    readonly Login_Greeting?: string;
    readonly Login_Display_Name?: string;
    readonly Login_Email?: string;
    readonly Login_Mobile_No?: string;
    readonly Login_Profile_Pic?: string | null;
    readonly Login_EMP_Code?: string | null;
    readonly Login_Password_Changed_At?: string | null;
}

interface TenantWire
{
    readonly Tenant_Name?: string | null;
    readonly Tenant_Logo?: string | null;
    readonly Tenant_Description?: string | null;
}

/** Tenant branding returned by Home/Initialize (`Tenant_Master_Image`). */
export interface HomeTenant
{
    readonly name: string | null;
    /** Raw logo value (base64 varbinary content, data URL or URL). */
    readonly logo: string | null;
    readonly description: string | null;
}

interface MenuShortcutWire
{
    readonly Login_Favorite_Menu_Code?: string;
    readonly Login_Favorite_Sort_Order?: number;
    readonly Login_Recent_Menu_Code?: string;
    readonly Login_Recent_Last_Opened_At?: string;
    readonly Menu_Name?: string;
    readonly Menu_Parent_Path?: string;
    readonly Menu_Icon?: string | null;
}

interface PreviousLoginWire
{
    readonly Login_At?: string;
    readonly Login_IP?: string;
    readonly Login_Device?: string;
    readonly Login_Location?: string | null;
}

export interface HomeShortcut
{
    readonly code: string;
    readonly name: string;
    readonly path: string | null;
    readonly icon: string | null;
    readonly lastOpened: string | null;
}

export interface HomeSummary
{
    readonly greeting: string;
    readonly name: string;
    readonly email: string;
    readonly mobile: string;
    readonly employeeCode: string | null;
    readonly passwordChangedAt: string | null;
    readonly profilePicture: string | null;
    readonly favorites: readonly HomeShortcut[];
    readonly tenant: HomeTenant | null;
}

export interface HomeActivity
{
    readonly recents: readonly HomeShortcut[];
    readonly previousLogin: {
        readonly at: string;
        readonly ip: string | null;
        readonly device: string | null;
        readonly location: string | null;
    } | null;
}

interface HomeInitializeWire
{
    readonly tables: {
        readonly Home_Page_User?: readonly HomeUserWire[];
        readonly Home_Page_Favorite_Menus?: readonly MenuShortcutWire[];
        readonly Tenant_Master_Image?: readonly TenantWire[] | TenantWire | null;
    };
}

function mapTenant(value: readonly TenantWire[] | TenantWire | null | undefined): HomeTenant | null
{
    const isList = (candidate: typeof value): candidate is readonly TenantWire[] => Array.isArray(candidate);
    const tenant: TenantWire | undefined = isList(value) ? value[0] : value ?? undefined;
    if (!tenant) return null;
    const result: HomeTenant = {
        name: tenant.Tenant_Name?.trim() || null,
        logo: tenant.Tenant_Logo?.trim() || null,
        description: tenant.Tenant_Description?.trim() || null,
    };
    return result.name || result.logo || result.description ? result : null;
}

interface HomeActivityWire
{
    readonly tables: {
        readonly Home_Previous_Login?: readonly PreviousLoginWire[];
        readonly Home_Recent_Menus?: readonly MenuShortcutWire[];
    };
}

/** Dashboard header/favorites must not wait for optional activity/history. */
export async function getHomeSummaryAsync(signal?: AbortSignal, loadingMode?: ApiLoadingMode): Promise<HomeSummary>
{
    const initial = await apiClient.get<HomeInitializeWire>("/api/Home/Initialize", { signal, loadingMode });
    const user = initial.data.tables.Home_Page_User?.[0];
    return {
        greeting: user?.Login_Greeting?.trim() || "Good Morning",
        name: user?.Login_Display_Name?.trim() || "",
        email: user?.Login_Email?.trim() || "",
        mobile: user?.Login_Mobile_No?.trim() || "",
        employeeCode: user?.Login_EMP_Code?.trim() || null,
        passwordChangedAt: user?.Login_Password_Changed_At || null,
        profilePicture: user?.Login_Profile_Pic || null,
        favorites: (initial.data.tables.Home_Page_Favorite_Menus ?? [])
            .toSorted((a, b) => (a.Login_Favorite_Sort_Order ?? 0) - (b.Login_Favorite_Sort_Order ?? 0))
            .flatMap((item) => item.Login_Favorite_Menu_Code ? [ {
                code: item.Login_Favorite_Menu_Code,
                name: item.Menu_Name || item.Login_Favorite_Menu_Code,
                path: item.Menu_Parent_Path || null,
                icon: item.Menu_Icon?.trim() || null,
                lastOpened: null,
            } ] : []),
        tenant: mapTenant(initial.data.tables.Tenant_Master_Image),
    };
}

/** Recent menus and login history load independently of essential Home content. */
export async function getHomeActivityAsync(signal?: AbortSignal): Promise<HomeActivity>
{
    const activity = await apiClient.get<HomeActivityWire>("/api/Home/Activity", { signal, loadingMode: "background" });
    const previous = activity.data.tables.Home_Previous_Login?.[0];
    return {
        recents: (activity.data.tables.Home_Recent_Menus ?? [])
            .toSorted((a, b) => (b.Login_Recent_Last_Opened_At || "").localeCompare(a.Login_Recent_Last_Opened_At || ""))
            .flatMap((item) => item.Login_Recent_Menu_Code ? [ {
                code: item.Login_Recent_Menu_Code,
                name: item.Menu_Name || item.Login_Recent_Menu_Code,
                path: item.Menu_Parent_Path || null,
                icon: item.Menu_Icon?.trim() || null,
                lastOpened: item.Login_Recent_Last_Opened_At || null,
            } ] : []),
        previousLogin: previous?.Login_At ? {
            at: previous.Login_At,
            ip: previous.Login_IP || null,
            device: previous.Login_Device || null,
            location: previous.Login_Location?.trim() || null,
        } : null,
    };
}
