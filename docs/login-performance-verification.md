# Login bundle and dependency fixes — 2026-10-29

Frontend-only change. No direct SQL access, schema changes, record writes or deployment was performed.

## Login size

This baseline predates the Ant Design migration. Login and the authenticated shell use separate route bundles. The production build measures both the initial page and Login route graphs.

| Measured production assets | Before | After | Limit |
| --- | --- | --- | --- |
| Login route JS + CSS gzip | 170.4 KiB | 159.3 KiB | 160 KiB |
| Initial JS + CSS gzip | 141.2 KiB | 128.6 KiB | 160 KiB |
| Initial CSS gzip | 19.6 KiB | 7.1 KiB | 25 KiB |

`tools/check-performance.mjs` and its limits were not changed. A browser regression checks that Login does not request authenticated-screen styles and loads Material error-message styles when feedback is displayed.

## Dependency patches

| Package | Before | After |
| --- | --- | --- |
| Vite | 8.3.2 | 8.3.5 |
| Vitest / @vitest/mocker | 4.1.11 | 4.1.12 |
| fast-uri (transitive) | 3.1.8 | 3.1.9 |
| Zod (transitive) | 4.6.5 | 4.6.7 |

The five npm audit findings are resolved: **0 vulnerabilities**. Patches were selected using the published package metadata and [Vite advisory](https://github.com/advisories/GHSA-587h-7wmj-h5pm), [Vitest advisory](https://github.com/vitest-dev/vitest/security/advisories/GHSA-qxg6-89mg-rqv8), [fast-uri advisory](https://github.com/fastify/fast-uri/security/advisories/GHSA-w74x-v6f9-j3xg) and [Zod advisory](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5). No forced major upgrade, security override or runtime UI dependency change was needed.

## Verification

- `npm run check`: exit 0; strict TypeScript, 121 tests, production build and all size budgets passed.
- `npm run security:audit`: exit 0; zero vulnerabilities across the installed dependency tree.
- `npm run doctor`: exit 0; reports 16 existing application-code warnings outside this task's scope.
- Full Playwright suite: 51 passed, 1 live-login test deliberately skipped. Authentication and mutation tests use intercepted responses to preserve the database boundary.
- Local Vite 8.3.5 serves HTTP 200 at `http://127.0.0.1:5173/login` and `http://localhost:5173/login`.
- The local Login was visually checked using live read-only branding responses, with no console errors. Browser proof: `output/login-bundle-fixed.jpg`.

No live sign-in, Save, Delete, password change or production deployment was performed. The existing unimplemented business forms and unavailable Delete API are unchanged.
