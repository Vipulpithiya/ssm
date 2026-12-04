import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
import type { MenuNode } from "@/Domain/Navigation/Index";

const mocks = vi.hoisted(() => ({ details: vi.fn(), frame: vi.fn() }));
vi.mock("@/Application/Authentication/Index", () => ({ useAuthentication: () => ({ session: { branchCode: 1 } }) }));
vi.mock("@/Application/Navigation/Index", () => ({ useMenus: () => ({ isPending: false, data: [] }) }));
vi.mock("@/Infrastructure/Roles/RoleService", () => ({ roleService: mocks }));
vi.mock("@/Presentation/Pages/Shared/ScreenPage", () => ({
    ScreenPage: (props: PropsWithChildren<{ menu: MenuNode }>) => {
        mocks.frame(props.menu);
        return <main>{props.children}</main>;
    },
}));
vi.mock("@/Presentation/Pages/Administration/Security/RolePermissionsEditor", () => ({
    RolePermissionsEditor: () => <p>Role editor</p>,
}));

import { RolesPage } from "@/Presentation/Pages/Administration/Security/RolesPage";

const menu: MenuNode = {
    code: "710101", name: "Roles", description: null, icon: null, parentCode: null,
    sortOrder: null, isLastLevel: true, children: [], actions: [
        { code: "03", name: "View", route: "/DataGrid?QString=710101-03", icon: "ViewIcon" },
        { code: "01", name: "New", route: "/Administration/Security/Roles?QString1=0", icon: "PlusIcon" },
    ],
};

beforeEach(() => { vi.clearAllMocks(); });

it("keeps the database toolbar metadata and order on the Roles form", () => {
    render(<QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={[ "/Administration/Security/Roles?QString1=0" ]}>
            <RolesPage menu={menu} />
        </MemoryRouter>
    </QueryClientProvider>);
    expect(screen.getByText("Role editor")).toBeInTheDocument();
    expect(mocks.frame.mock.calls[0]?.[0]).toBe(menu);
});

it("does not load a record for an ungranted grid action", () => {
    render(<QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={[ "/Administration/Security/Roles?QString1=7" ]}>
            <RolesPage menu={menu} record={{ key: "7", actionCode: "02" }} />
        </MemoryRouter>
    </QueryClientProvider>);
    expect(screen.getByText("You do not have permission to open this Role action.")).toBeInTheDocument();
    expect(screen.queryByText("Role editor")).not.toBeInTheDocument();
    expect(mocks.details).not.toHaveBeenCalled();
});
