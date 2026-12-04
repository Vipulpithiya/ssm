# SSM Frontend Architecture

## Goal

Build one clean React frontend for the existing TESTAPI service. The project is an application, not a reusable platform, so it keeps clear boundaries without reproducing the package complexity of `LM_v31`.

## Technology baseline

- React 19
- TypeScript strict mode
- Vite
- TanStack Query for server state
- Axios for HTTP transport
- React Router for browser routing
- Ant Design for UI primitives and the default Light and Dark themes
- Self-hosted Outfit variable font

## Dependency direction

```text
Presentation
    ↓
Application
    ↓
Domain
    ↑
Infrastructure
```

`Domain` is independent. `Application` coordinates use cases. `Infrastructure` implements API/browser concerns. `Presentation` renders the application and calls Application hooks/use cases.

## Source layout

```text
src/
├── Domain/
│   ├── Authentication/
│   ├── Menu/
│   ├── Profile/
│   └── Administration/
├── Application/
│   ├── Authentication/
│   ├── Session/
│   ├── Menu/
│   └── Features/
├── Infrastructure/
│   ├── Api/
│   ├── Authentication/
│   └── Browser/
├── Presentation/
│   ├── App/
│   ├── Components/
│   ├── Forms/
│   ├── Layout/
│   ├── Pages/
│   ├── Routes/
│   └── Styles/
└── Shared/
    ├── Constants/
    ├── Formatting/
    ├── Guards/
    └── Utils/
```

## Custom component rule

Ant Design is the underlying component library, but application screens should be written against our reusable custom controls.

Examples:

```text
Ant Design Input       → TextBox
Ant Design InputNumber → NumericTextBox
Ant Design Select      → DropDown
Ant Design Button      → Button
Ant Design Checkbox    → CheckBox
Ant Design Modal       → Dialog
Ant Design Table       → DataGrid
Ant Design Menu        → NavigationMenu
```

Component names stay generic and product-neutral. Do not prefix reusable UI components with `SSM` or `Ssm`.

The wrapper owns our label behavior, sizing, validation presentation, accessibility defaults, theme conventions and API. Feature pages should not repeat those decisions.

Load component styles with the route that uses them. The public Login loads its own controls and theme, with sign-in notifications loaded on demand.

## API rule

The browser communicates with the same-origin `/TESTAPI` path. During local development Vite proxies that path to `https://www.citl.co.in/TESTAPI`; production should serve or reverse-proxy the same path to TESTAPI. SQL Server remains developer/agent reference context and is never part of browser application code.

Successful Login returns the initial JWT in the response body as `token`; the Login service stores it before session initialization. Authenticated requests then attach `Authorization: Bearer <token>`. TESTAPI also exposes `X-Renewed-Token`; the shared API client accepts renewal or clears a 401 only when the request belongs to the current stored token. Late responses cannot overwrite or clear a replacement user/branch session. Browser token state is never placed in React component props or URL parameters.

API request/response wire names stay in Infrastructure. Domain/Application code should use clean TypeScript names where mapping improves readability.

## Authentication flow

```text
Login Page Settings + Brand Settings
                ↓
             Login UI
                ↓
       Login/Authentication
                ↓
        Bearer/session state
                ↓
      Session/Initialize
                ↓
        Authenticated Shell
```

## Authenticated shell flow

```text
Session
  ↓
Branch/Menu API
  ↓
Header + Sidebar + Content + Footer
  ↓
Authorized menu route
  ↓
Compiled React page
```

Menus and access are server-driven. The frontend must not invent permission grants or hardcode the user's available navigation tree.

## Menu, screen and toolbar model

`GET /api/Login/Branch/Menu` is the frontend authorization source for the active branch. It returns the menu hierarchy and the authorized action rows separately. Infrastructure combines them into one `MenuNode` model where each leaf contains its granted `MenuAction[]`.

```text
Branch/Menu
  ├── Login_Branch_Menus
  └── Login_Branch_Menus_Actions
             ↓
       MenuNode hierarchy
             ↓
Sidebar leaf Menu_Code
             ↓
Common Toolbar(menu.actions)
             ↓
Compile-time ScreenRegistry (business content)
```

The toolbar binds authorized action rows in API response order, preserving labels and using only `Action_Icon` without label or icon fallbacks. A missing compiled business screen does not hide the toolbar; its content area shows the compact 404. A branch switch reloads the menu query so the same user's toolbar permissions can change with the branch.

`Menu_Action_Route` is the browser page-route contract for an authorized action. Toolbar clicks navigate to that stored relative route directly, including legacy query names such as `QString` and `QString1`; the frontend does not rewrite action routes into synthetic `/menu/{code}` URLs. The route is still treated only as navigation metadata and never as an arbitrary React import/module path or external URL.

The owning menu is recovered from the authorized action rows whenever the URL changes. Exact path + query matches identify routes such as `DataGrid?QString=<menu-action-code>`; direct master-form pages can also keep the same owning menu when `QString1` later changes from `0` to a record key. This keeps the sidebar selection and header title tied to the menu while the browser URL changes between action pages. Clicking a leaf menu or opening its bare `/menu/:code` URL opens the first authorized action in API response order, including Roles. Explicit action and record URLs remain unchanged.
