import { createElement, lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { MenuScreenProps } from "@/Presentation/Pages/Shared/MenuScreenProps";

export type MenuScreenComponent = ComponentType<MenuScreenProps> | LazyExoticComponent<ComponentType<MenuScreenProps>>;

function lazyScreen<TModule extends Record<string, unknown>, TKey extends keyof TModule>(
    importer: () => Promise<TModule>,
    exportName: TKey,
): LazyExoticComponent<ComponentType<MenuScreenProps>>
{
    return lazy(async () => ({ default: (await importer())[exportName] as ComponentType<MenuScreenProps> }));
}

/** Compile-time screen registry. Database/API menu codes never become arbitrary module paths. */
export const ScreenRegistry: ReadonlyMap<string, MenuScreenComponent> = new Map([
    [ "010101", lazyScreen(() => import("@/Presentation/Pages/Masters/Inventory/WarehousePage"), "WarehousePage") ],
    [ "010103", lazyScreen(() => import("@/Presentation/Pages/Masters/Inventory/BinPage"), "BinPage") ],
    [ "010105", lazyScreen(() => import("@/Presentation/Pages/Masters/Inventory/UomPage"), "UomPage") ],
    [ "010107", lazyScreen(() => import("@/Presentation/Pages/Masters/Inventory/GroupPage"), "GroupPage") ],
    [ "010109", lazyScreen(() => import("@/Presentation/Pages/Masters/Inventory/SubGroupPage"), "SubGroupPage") ],
    [ "010111", lazyScreen(() => import("@/Presentation/Pages/Masters/Inventory/BrandPage"), "BrandPage") ],
    [ "010113", lazyScreen(() => import("@/Presentation/Pages/Masters/Inventory/ManufacturerPage"), "ManufacturerPage") ],
    [ "010125", lazyScreen(() => import("@/Presentation/Pages/Masters/Inventory/ProductPage"), "ProductPage") ],
    [ "010301", lazyScreen(() => import("@/Presentation/Pages/Masters/Purchase/SupplierTypePage"), "SupplierTypePage") ],
    [ "010309", lazyScreen(() => import("@/Presentation/Pages/Masters/Purchase/SupplierPage"), "SupplierPage") ],
    [ "010501", lazyScreen(() => import("@/Presentation/Pages/Masters/Sales/CustomerTypePage"), "CustomerTypePage") ],
    [ "010509", lazyScreen(() => import("@/Presentation/Pages/Masters/Sales/CustomerPage"), "CustomerPage") ],
    [ "010701", lazyScreen(() => import("@/Presentation/Pages/Masters/HrPayroll/DepartmentPage"), "DepartmentPage") ],
    [ "010703", lazyScreen(() => import("@/Presentation/Pages/Masters/HrPayroll/DesignationPage"), "DesignationPage") ],
    [ "010901", lazyScreen(() => import("@/Presentation/Pages/Masters/Finance/GeneralLedgerPage"), "GeneralLedgerPage") ],
    [ "010903", lazyScreen(() => import("@/Presentation/Pages/Masters/Finance/SubLedgerPage"), "SubLedgerPage") ],
    [ "010905", lazyScreen(() => import("@/Presentation/Pages/Masters/Finance/CashPage"), "CashPage") ],
    [ "010907", lazyScreen(() => import("@/Presentation/Pages/Masters/Finance/BankPage"), "BankPage") ],
    [ "010911", lazyScreen(() => import("@/Presentation/Pages/Masters/Finance/PaymentModesPage"), "PaymentModesPage") ],
    [ "710101", lazyScreen(() => import("@/Presentation/Pages/Administration/Organization/TenantPage"), "TenantPage") ],
    [ "710103", lazyScreen(() => import("@/Presentation/Pages/Administration/Organization/BranchPage"), "BranchPage") ],
    [ "710301", lazyScreen(() => import("@/Presentation/Pages/Administration/Security/RolesPage"), "RolesPage") ],
    [ "710303", lazyScreen(() => import("@/Presentation/Pages/Administration/Security/UsersPage"), "UsersPage") ],
    [ "710325", lazyScreen(() => import("@/Presentation/Pages/Administration/Security/PasswordResetPage"), "PasswordResetPage") ],
    [ "710501", lazyScreen(() => import("@/Presentation/Pages/Administration/LoginPage/DefaultSettingsPage"), "DefaultSettingsPage") ],
    [ "710503", lazyScreen(() => import("@/Presentation/Pages/Administration/LoginPage/SeasonalSettingsPage"), "SeasonalSettingsPage") ],
]);

export function renderRegisteredScreen(props: MenuScreenProps): React.ReactElement | null
{
    const screen = ScreenRegistry.get(props.menu.code);
    return screen === undefined ? null : createElement(screen, props);
}
