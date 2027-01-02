# SSM_LM_v31 workspace rules

## Scope

- This repository is frontend-only.
- The frontend consumes the existing TESTAPI service at `https://www.citl.co.in/TESTAPI`.
- The OpenAPI document is `https://www.citl.co.in/TESTAPI/swagger/v1/swagger.json`.
- Do not create a replacement backend or duplicate existing TESTAPI behavior in this repository.

## Frontend architecture

- Use React 19, strict TypeScript, Vite, TanStack Query, Axios and React Router.
- Use Ant Design for UI components. Adapt shared controls in `ModelComponents` through local source imports.
- Preserve the layer direction documented in `docs/frontend-architecture.md`.
- Feature pages should use reusable custom controls from `Presentation/ModelComponents` whenever a wrapper exists.
- Do not put HTTP/data-access logic inside presentation components.

## UI rules

- Apply the orange brand palette (`#ff6b2a`) through Ant Design theme tokens and the shared `--app-*` tokens.
- Use visible labels alongside the stock Ant Design input appearance.
- Use the shared Platform authentication shell and stock Ant Design inputs and buttons on Login. Keep shared feature control wrappers for validation and behavior.
- Custom component names must stay generic. Use names such as `TextBox`, `PasswordBox`, `Button`, `CheckBox`, `DropDown`, `Dialog`, `DataGrid`, and `NavigationMenu`; do not prefix component names with `SSM` or `Ssm`.
- Every editable form uses the shared `FormFooter`, always in this order: `Save`/`Update`, `Reset`, then the `Unsaved changes` badge. Do not build page-specific action bars. Change Password is the exception: `Change password`, then `Cancel`.
- Keep the UI compact, responsive and appropriate for an operational business application.
- Support exactly `Light` and `Dark` themes. Default to Light, persist the explicit user selection, do not add a System theme, and use the Ant Design default and dark algorithms plus shared app tokens instead of hard-coded light-only colors.

## Menu and screen rules

- One authorized leaf `Menu_Code` maps to one compiled React screen file through the screen registry.
- Never resolve an arbitrary module path from API/database data. The API supplies a stable Menu code; the frontend registry supplies the compiled component.
- Every leaf-menu screen uses the same reusable `Toolbar` component for menu actions.
- Toolbar visibility is driven only by `Login/Branch/Menu -> Login_Branch_Menus_Actions` for the authenticated user and active branch. Screens must not hardcode user permissions.
- Known toolbar ordering is `New`, `Edit`, `View`, `Delete`; special single-purpose actions such as `Manage`, `Configure`, and `Reset` are also supported.
- After a branch switch, validate the candidate session before committing the replacement token; then update the cached session from that validated response and reload menu authorization for the new branch.
- UI permission hiding is not a backend security boundary; TESTAPI mutation endpoints should independently enforce authorization.

## Performance and quality rules

- Public Login and the authenticated application boundary stay code-split. Do not eagerly import `ApplicationShell` or all feature/menu screens into the public entry path.
- Every leaf Menu screen remains lazy-loaded through the compile-time screen registry so future CRUD screens do not inflate Login startup.
- Avoid broad `Presentation/ModelComponents/AppControls` imports from entry/public-route modules when direct component imports prevent side-effectful UI modules/CSS from entering the initial bundle.
- Keep component styles and providers within the routes that need them.
- Outfit is self-hosted. Do not add Google Fonts or other runtime font-CDN dependencies.
- TanStack Query GET functions should consume the provided `AbortSignal` when the underlying client supports cancellation.
- Do not enable `refetchOnWindowFocus` for stable session/configuration data without a concrete freshness requirement.
- `npm run check` is the mandatory fast quality gate: strict typecheck, unit/integration tests, production build and performance budgets.
- `npm run verify` is the release/browser gate and adds Playwright E2E coverage.
- Keep the initial entry JavaScript below `125 KiB` gzip, initial CSS below `25 KiB` gzip and total initial JS+CSS below `160 KiB` gzip unless an explicit review changes the budget.
- Keep `npm audit` clean. Do not retain a new dependency that introduces an unresolved moderate/high/critical advisory without explicit review.

## Database boundary

- Browser code must use the existing API and must never connect directly to SQL Server or receive database credentials.
- Database inspection remains read-only: metadata and `SELECT` / `WITH ... SELECT` only. Do not execute stored procedures, mutations or administration commands.
- Never commit database credentials or put them in Vite/React environment variables.
- Keep SQL scripts, migrations, schema exports and database administration tools outside this frontend repository.
- Frontend build, test and deployment workflows must not run database migrations or administration commands.

## Source of truth

- Use the live OpenAPI contract for request shape, validation rules, authentication, and endpoint behavior.
- Prefer existing TESTAPI endpoints over direct SQL data access in application code.

## API regression rule

- Do not declare an API-integrated screen complete from a successful build alone.
- For each implemented API workflow, verify the live endpoint contract with direct HTTP/curl-style checks, then verify the same workflow from the browser screen.
- Compare the browser network request body against the OpenAPI required fields and validation limits; confirm custom input values reach the request exactly as intended.
- Exercise client-side invalid input and confirm it does not send a request when validation should block submission.
- Exercise at least one server-side failure path and confirm internal SQL/server details are not leaked to the UI.
- For authenticated workflows, verify Bearer attachment, renewed-token handling, session restoration, 401 recovery, protected routing, and the browser console/network state.
- Never use or expose stored passwords for regression. Successful authentication must use credentials entered explicitly for application testing.
