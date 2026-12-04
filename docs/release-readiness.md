# SSM Release Readiness

## Verification commands

Use the fast local quality gate during normal development:

```powershell
npm run check
```

It runs:

- strict TypeScript 7 type checking;
- Vitest unit/integration regressions;
- the Vite production build;
- gzip performance budgets for the initial application payload;
- a built-output check that rejects Google Fonts references.

Use the complete release regression before a release:

```powershell
npm run verify
```

This adds the dependency security audit plus Playwright tests against `vite preview`, including Login validation, theme persistence, protected-route redirect, desktop/mobile no-scroll behavior, Login-content cache reuse, external-font regression, and a mocked full authentication/session/menu/branch/logout lifecycle.

## Optional live TESTAPI authentication regression

The repository never stores test credentials. To run the real TESTAPI Login/session/menu/logout browser regression, provide credentials only in the current shell environment:

```powershell
$env:SSM_E2E_USER = "<test-user>"
$env:SSM_E2E_PASSWORD = "<test-password>"
npm run test:e2e
```

The live-auth test is skipped automatically when either environment variable is absent.

## Current performance baseline

Baseline before the October 2026 optimization pass:

- application JavaScript: approximately `624.6 KB` raw / `195.3 KB` gzip in one entry chunk;
- global CSS: approximately `245.4 KB` raw / `32.6 KB` gzip;
- no route/screen lazy loading;
- Previous UI styles requested Google Fonts even though Roboto was bundled locally.

Current enforced initial-load budget:

- entry JavaScript: at most `125 KiB` gzip;
- initial CSS: at most `25 KiB` gzip;
- total initial JS + CSS: at most `160 KiB` gzip.
- complete public Login route graph: at most `160 KiB` gzip.

The current measured build is approximately:

- entry JavaScript: `113.9 KiB` gzip;
- initial JavaScript including preload: `117.2 KiB` gzip;
- initial CSS: `19.6 KiB` gzip;
- initial JS + CSS: `136.8 KiB` gzip;
- complete public Login route JS + CSS dependency graph: `146.5 KiB` gzip.

Authenticated shell and individual menu screens are loaded only when needed.

Outfit is self-hosted with Latin and Latin Extended variable-font assets.

## Current automated coverage

- navigation hierarchy and authorization helpers;
- base64 image data-URL mapping;
- token-storage normalization and change notifications;
- Light/Dark theme persistence;
- Login content placeholder behavior so sign-out never blocks on branding APIs;
- public Login branding/image session-cache reuse across reloads;
- anonymous Login validation without unwanted API submission;
- Login desktop/mobile zero-page-scroll geometry;
- protected deep-link redirect;
- absence of Google Fonts network requests;
- complete mocked frontend Login → Session → Menu → shell lifecycle;
- known defective branch replacement-token rejection while preserving the previous branch/token;
- sign-out returning immediately to an interactive Login screen without refresh.

## Remaining external/backend constraints

### Login image delivery

`GET /api/Login/Page/Settings` currently carries both Login images as base64 JSON. The live response is roughly `320 KB` uncompressed and can transfer more than `200 KB` even when only one image is relevant to the current viewport. The frontend now mounts/decodes only the applicable desktop or mobile image, but the network payload cannot be eliminated client-side.

SSM caches this public response in `sessionStorage` for five minutes after a successful fetch, so same-tab refresh/sign-out cycles do not repeatedly download the image payload. The cache is public branding only and contains no authentication/session data.

Recommended TESTAPI improvement: expose versioned/cacheable image URLs or image endpoints, preferably WebP/AVIF, with `ETag` and long-lived `Cache-Control` where appropriate.

### Branch switch token

Live branch-switch validation on 2026-10-08 confirmed that the replacement JWT includes `Session_Login_ID` and the correct requested `Session_Branch_Code`, while `Session/Initialize` returns the **previous/default branch code** instead. The frontend correctly rejects that mismatched session and preserves the original token. TESTAPI must return the selected JWT branch from `Login_Session_Details.Login_Branch_Code` and use it for branch-dependent authorization/menu results.

Confirmed backend cause: API metadata `110109` still reads the login's default branch and is missing the JWT `Session_Branch_Code` input. See [`sql/20261008_110109_session_branch.sql`](sql/20261008_110109_session_branch.sql) for the versioned SQL change. The database must be updated under a separate authorized deployment.

### Business screens

Many current menu files are lightweight placeholders because TESTAPI does not expose matching CRUD/list APIs for most Master-menu leaves. Production readiness for those workflows depends on implementing the actual API-backed screens and adding regression tests for each endpoint once the contracts exist.

## Performance rules for future screens

- keep feature screens lazy-loaded by Menu code;
- import only the controls and styles used by the feature;
- do not add a broad component-barrel import to an initial/public route when direct imports avoid pulling side effects;
- use TanStack Query cancellation signals for GET operations;
- avoid refetch-on-focus unless the data genuinely needs that freshness;
- do not embed large binary images in new JSON contracts;
- keep `npm run check` green before considering a feature complete.

## Production Nginx

`deploy/nginx/ssm.locations.conf.example` contains the recommended SPA fallback, immutable hashed-asset caching, gzip compression, same-origin TESTAPI proxy and baseline security headers. Apply those directives inside the real HTTPS server block and keep the deployment root path/environment-specific TLS settings outside the repository example.
