# UTCLSDM deployment contract

UTCLSDM is the **only** production build in this repository.

- `npm run build`: Vite base path `/UTCLSDM/`, HTML title `UTCLSDM`.
- API base: `/UTCLSDMAPI`, also the development/preview proxy path.
- `npm run test:e2e` includes a public API smoke test; optionally set
  `UTCL_SMOKE_ORIGIN=https://www.citl.co.in` to run that test against
  the deployed site.
- Keep credentials, environment files and `dist/` outside Git.

## IIS

- Site: `citl.co.in`
- Application: `/utclsdm`
- Physical folder: `D:\citl.co.in\Apps\CITLUTCL`
- Application pool: `citlrootpool` (shared with `/UTCLSDMAPI`)
- URL: `https://www.citl.co.in/UTCLSDM/`
- API Swagger: `https://www.citl.co.in/UTCLSDMAPI/swagger/index.html`

The deployment checks the **exact** IIS application path and folder;
it never modifies the API application or other IIS applications.
Because `citlrootpool` is shared, do not stop or restart it.
The existing `web.config` is preserved. A versioned backup retains the
previous release; artifact hashes, browser routes, and asset responses
are verified after switching releases.

The UTCLSDM backend may have fewer APIs than older system versions.
Anonymous login checks do not replace authenticated user testing.
