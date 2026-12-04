# SSM Frontend Implementation Roadmap

This roadmap defines the planned implementation order. A phase is completed only when its affected frontend scope builds successfully and its core flow is reviewable.

## Phase 1 — Foundation and Design System

Create the stable frontend base before implementing business screens.

Deliverables:

- React 19 + TypeScript + Vite project.
- `@/` source alias and strict TypeScript configuration.
- TanStack Query root provider.
- Axios/API configuration foundation.
- React Router foundation.
- Ant Design controls with default Light and Dark appearance.
- Roboto typography baseline.
- Clean architecture folders: Domain, Application, Infrastructure, Presentation and Shared.
- Initial custom-component system with generic component names.
- Standard visible labels for editable inputs.
- Initial controls: Button, TextBox, PasswordBox, CheckBox, Loader/Progress, validation/helper presentation and common page/form primitives.

Exit condition: the project builds cleanly and the component foundation is ready to build the real Login page without feature pages importing raw UI primitives unnecessarily.

## Phase 2 — Login and Authentication

Build the first real application workflow against TESTAPI.

API operations:

- `GET /api/Login/Page/Settings`
- `GET /api/Login/Brand/Settings`
- `POST /api/Login/Authentication`
- `GET /api/Login/Session/Initialize`

Deliverables:

- Public Login layout.
- Login page welcome text/images from API.
- Brand/footer settings from API.
- Login form built from custom controls.
- Stock Ant Design login inputs and visible labels.
- Required validation and server error handling.
- Browser/device/location payload handling required by the current API contract.
- Bearer credential handling.
- Central authenticated-session state.
- Login redirect into the protected application.
- Anonymous/protected route behavior.

Exit condition: a real user can sign in through TESTAPI, the JWT returned in the Login response body is stored, `Session/Initialize` succeeds with Bearer authentication, and the frontend enters the protected application.

## Phase 3 — Application Shell, Branch and Navigation

Build the common UI shown after authentication.

API operations:

- `POST /api/Login/Branch/Switch`
- `GET /api/Login/Branch/Menu`

Deliverables:

- `ApplicationShell` custom layout.
- Responsive Header.
- Responsive Sidebar.
- Footer.
- Account/user menu.
- Branch selector/switching.
- Hierarchical menu generation from TESTAPI.
- One compiled React screen file per authorized leaf `Menu_Code`.
- Common permission-aware Toolbar driven by the active menu's action grants.
- Active menu highlighting and open-parent tracking.
- Safe route normalization.
- Route-to-compiled-screen registry.
- Unauthorized/missing screen behavior.
- Responsive desktop/tablet/mobile navigation.

Exit condition: after login, the application renders the server-authorized menu tree and navigates between compiled React screens inside the common shell.

## Phase 4 — Home and Navigation Experience

API operations:

- `GET /api/Home/Initialize`
- `GET /api/Home/Activity`
- `GET /api/Profile/Favorite-Menus`
- `POST /api/Profile/Favorite-Menus/Update`

Deliverables:

- Home dashboard.
- User summary.
- Favorite menu shortcuts.
- Recent menu/activity presentation where supported by API data.
- Previous login information.
- Menu search/quick navigation if useful after the core shell is stable.

Exit condition: authenticated users land on a useful home experience and can reach their authorized screens efficiently.

## Phase 5 — Profile and Account

API operations:

- `GET /api/Profile/Details`
- `POST /api/Profile/Update`
- `POST /api/Profile/Change-Password`
- `GET /api/Profile/Login-Activity`

Deliverables:

- Profile details page.
- Profile edit form using shared inputs and visible labels.
- Change-password form.
- Login activity screen.
- Reusable operation-result dialog/message behavior.

Exit condition: all currently exposed profile/account operations are available through consistent SSM components.

## Phase 6 — Organization Administration

API operations:

- `GET /api/Administration/Organization/Tenant/Details`
- `POST /api/Administration/Organization/Tenant/Update`
- `GET /api/Administration/Organization/Branch/Details`
- `POST /api/Administration/Organization/Branch/Save`
- `GET /api/Administration/LoginPage/Settings/Details`
- `POST /api/Administration/LoginPage/Settings/Save`

Deliverables:

- Expand shared form controls required by administration screens.
- Tenant screen.
- Branch screen.
- Login Page Settings screen.
- Image/file field behavior required by the API.
- Consistent save/result handling.

Exit condition: organization configuration is fully manageable through the frontend with the API's validation limits respected.

## Phase 7 — Security Administration

API operations:

- `GET /api/Administration/Security/Role/Details`
- `POST /api/Administration/Security/Role/Save`
- `GET /api/Administration/Security/Users/Details`
- `POST /api/Administration/Security/Users/Save`

Deliverables:

- Role editor.
- Menu/action permission mapping UI.
- User editor.
- Branch/role mapping UI.
- Shared selection/tree/grid components where the screens benefit from them.
- `DataGrid` introduced/expanded where tabular administration requires it.

Exit condition: role and user administration work from the server contract without hardcoded permission data.

## Phase 8 — UX, Reliability and Release Readiness

Deliverables:

- Material 3 consistency review.
- Label and validation consistency review across editable fields.
- Responsive review for desktop, tablet and mobile.
- Keyboard/focus/accessibility review.
- Loading, empty, error and offline/network states.
- Route refresh/deep-link behavior.
- API cancellation and duplicate-submit protection where needed.
- Bundle/code-splitting review.
- Automated unit/integration regressions for shared authentication, navigation, theme and utility behavior.
- Production-preview Playwright coverage for Login, protected routing, responsive/no-scroll layout, theme persistence and authentication lifecycle.
- Enforced gzip performance budgets for the initial JS/CSS payload.
- Self-hosted font verification with no Google Fonts request.
- Production Nginx caching, SPA fallback and security-header deployment reference.
- Production build verification.
- Final documentation sync.

Foundation status as of 2026-10-06: the regression suites, route/screen lazy loading, API cancellation for current GET queries, local-font enforcement and performance budgets are implemented. Phase 8 remains open until the real API-backed business screens are implemented and receive their own workflow regressions.

Exit condition: the complete currently exposed TESTAPI frontend is consistent, responsive, build-clean and ready for deployment review.

## Implementation rule across every phase

Share reusable form behavior in `ModelComponents`. Use Ant Design defaults for input appearance, visible labels, validation and spacing.

Every API-integrated phase also requires regression evidence from both direct HTTP/curl-style checks and the actual browser screen. Browser request payloads must be compared against the live OpenAPI contract before the phase is considered complete.
