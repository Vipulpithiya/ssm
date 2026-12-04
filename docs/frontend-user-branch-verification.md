# Frontend user and branch verification — 2026-10-29

Scope: frontend fixes and read-only live inspection. No database objects or records were created, updated or deleted in this verification. Department, Designation and Payment Modes were excluded as requested. No deployment was performed.

## Fixes

- Grid Edit commands use the returned `DataGrid_Edit_Route` and record key. Edit-only users no longer depend on a New grant.
- Record navigation rechecks the current menu/action grant, the grid's edit column, its editor template and the complete record URL. History state cannot convert View into an editable form.
- Session caches refresh when the user, tenant or branch changes, including token changes in another tab. Old Role, profile, grid and menu caches are removed.
- Late token-renewal, 401 and branch-switch responses preserve the replacement session. Role/Profile Save completions cannot update the replacement user's cache or show its predecessor's result. A profile photo upload cannot continue into Profile/Update after the session changes.
- Toolbar labels, icons, routes and response order remain database-driven.

## Live checks (read-only)

- OpenAPI fetched directly over HTTP: 25 documented paths, Role Details/Save contracts confirmed, no Delete endpoint.
- Through the local proxy, the existing authenticated session returned HTTP 200 for Roles menu, grid Initialize, grid Execute and existing Role Details.
- The Roles Edit grid returned three existing rows. Its editor template was `Admin/Role/RoleMaster?QString1=Key`.
- Opened an existing role from the local browser and verified its saved fields and permission mappings. No field or permission was changed and Save was not pressed.
- Local Vite frontend remains available at `http://127.0.0.1:5173`.

## Isolated regression

All requests in the new multi-user/branch suite are intercepted. Its tokens, users, branches and Save results are synthetic; no test Save or Delete is forwarded to TESTAPI.

| Check | Result |
| --- | --- |
| Strict TypeScript | Passed |
| Unit/integration tests | 121 passed across 23 files |
| Production build | Passed |
| Browser suite | 50 passed, 1 live-login test deliberately skipped |
| User/branch matrix | Administrator, edit-only, view-only and delete-only personas; two branch/tenant contexts |
| Create/Edit Save | Exact Bearer and complete mapping payloads; required-field rejection; failure handling; preservation of existing grants |
| Restricted actions | No Save for view/delete-only users; forged editor contexts rejected; Delete warning sends no mutation |
| Session transitions | Branch switching, cross-tab user replacement, late responses, profile Save/upload isolation |

## Remaining limits

- Real Save/Delete persistence and additional real-user sign-ins were not exercised because live database writes were forbidden. Existing-session live reads do not establish server-side mutation authorization.
- Delete has no TESTAPI endpoint. The row action safely reports this; frontend code cannot supply server-side deletion.
- CRUD verification covers the implemented Roles editor and shared grid actions. Other master business forms that are compiled placeholders remain unimplemented; this change does not supply them.
- Legacy editor links require the owning grid's browser history context; open those records from their authorized grid rather than copying the legacy URL into a new tab.
- The original Login budget failure and five development-dependency advisories were resolved in the subsequent frontend-only [Login/dependency follow-up](login-performance-verification.md). That follow-up passes the unchanged size budgets and npm audit.

Browser proof: `output/roles-existing-record-verified.jpg`.
