import { App as AntApp } from "antd";
import { lazy } from "react";
import { Route, Routes } from "react-router-dom";
import { ApplicationShell } from "@/Presentation/Layout/ApplicationShell/ApplicationShell";
import { OperationDialogHost } from "@/Presentation/ModelComponents/OperationDialog/OperationDialog";
import { AntDesignProvider } from "@/Presentation/Theme/AntDesignProvider";
import { ProtectedRoute } from "./ProtectedRoute";
import { RouteLoader } from "./RouteLoader";

const HomePage = lazy(() => import("@/Presentation/Pages/Home/HomePage").then((module) => ({ default: module.HomePage })));
const ProfilePage = lazy(() => import("@/Presentation/Pages/Account/ProfilePage").then((module) => ({ default: module.ProfilePage })));
const FavoriteMenusPage = lazy(() => import("@/Presentation/Pages/Account/FavoriteMenusPage").then((module) => ({ default: module.FavoriteMenusPage })));
const LoginActivityPage = lazy(() => import("@/Presentation/Pages/Account/LoginActivityPage").then((module) => ({ default: module.LoginActivityPage })));
const IconReferencePage = lazy(() => import("@/Presentation/Pages/Docs/IconReferencePage").then((module) => ({ default: module.IconReferencePage })));
const ChangePasswordPage = lazy(() => import("@/Presentation/Pages/Account/ChangePasswordPage").then((module) => ({ default: module.ChangePasswordPage })));
const AccountSectionPage = lazy(() => import("@/Presentation/Pages/Account/AccountSectionPage").then((module) => ({ default: module.AccountSectionPage })));
const MenuScreenHost = lazy(() => import("./MenuScreenHost").then((module) => ({ default: module.MenuScreenHost })));
const MenuActionRouteHost = lazy(() => import("./MenuActionRouteHost").then((module) => ({ default: module.MenuActionRouteHost })));

/** Registers protected screens inside the lazy authenticated boundary. */
export function AuthenticatedRouteLayout(): React.JSX.Element
{
    return (
        <AntDesignProvider>
          <AntApp>
            <OperationDialogHost />
            <Routes>
            <Route element={<ProtectedRoute><ApplicationShell /></ProtectedRoute>}>
                <Route path="/" element={<HomePage />} />
                <Route path="/profile" element={<RouteLoader><ProfilePage /></RouteLoader>} />
                <Route path="/change-password" element={<RouteLoader><ChangePasswordPage /></RouteLoader>} />
                <Route path="/favorite-menus" element={<RouteLoader><FavoriteMenusPage /></RouteLoader>} />
                <Route path="/preferences" element={<RouteLoader><AccountSectionPage title="Preferences" preferences /></RouteLoader>} />
                <Route path="/login-activity" element={<RouteLoader><LoginActivityPage /></RouteLoader>} />
                <Route path="/icon-reference" element={<RouteLoader><IconReferencePage /></RouteLoader>} />
                <Route path="/help" element={<RouteLoader><AccountSectionPage title="Help" /></RouteLoader>} />
                <Route path="/support" element={<RouteLoader><AccountSectionPage title="Support" /></RouteLoader>} />
                <Route path="/about" element={<RouteLoader><AccountSectionPage title="About" /></RouteLoader>} />
                <Route path="/menu/:menuCode" element={<RouteLoader><MenuScreenHost /></RouteLoader>} />
                <Route path="*" element={<RouteLoader><MenuActionRouteHost /></RouteLoader>} />
            </Route>
            </Routes>
          </AntApp>
        </AntDesignProvider>
    );
}
