# UTCLSDM frontend

React 19 / TypeScript / Vite 8 application for **UTCLSDM**.

This repository builds **only UTCLSDM**. There is no SSM build mode.

## URLs

- App: `https://www.citl.co.in/UTCLSDM/`
- API: `https://www.citl.co.in/UTCLSDMAPI`
- Swagger: `https://www.citl.co.in/UTCLSDMAPI/swagger/index.html`

## Build and test

```sh
npm ci
npm run typecheck
npm run test
npm run build
npm run test:e2e
```

`npm run build` emits the production app at `/UTCLSDM/`, using the
same-origin API at `/UTCLSDMAPI`. Development and local preview proxy
`/UTCLSDMAPI` to `https://www.citl.co.in`.

Use `npm run dev` for local development. Keep local configuration and credentials outside Git.

## Deployment

GitHub Actions builds, tests, packages, and deploys commits to `main`
over the pinned SSH connection. Only the IIS application `/utclsdm`
at `D:\citl.co.in\Apps\CITLUTCL` is replaced. Its existing
`web.config` and license material are retained and the previous
release is saved for rollback.

### Mandatory local pre-push checks

Run `npm run hooks:install` once in a local clone to enable the
versioned `pre-push` hook. It runs
`tools/Invoke-LocalPrePush.ps1 -RequireClean` on every push. This
checks the **exact committed worktree**: an `npm ci` lockfile install,
deployment rollback and HTTP hash tests, SSH control-session/reset
simulation, React Doctor, TypeScript/unit tests, Vite build, performance
and dependency audit, the full Chrome/Playwright suite, and a
license-preserving release package. Any failure blocks the push.

For a manual validation while editing, use `npm run preflight:local`.
Use `pwsh -NoProfile -File tools/Invoke-LocalPrePush.ps1 -SkipNpmCi`
when dependencies have already been installed from the lockfile.

The SSH test simulates server resets locally; a successful test does not
prove the live server is reachable. The production GitHub Actions job
uses one authenticated SSH connection for staging, transfer and
activation to avoid repeated key exchanges on Windows OpenSSH.

The application uses `citlrootpool`, which is **shared with the API**:
deployment must not stop or restart that pool. See
`docs/utclsdm-build.md` and `deploy/iis/Deploy-Frontend.ps1`.

The backend's supported routes are determined by
`https://www.citl.co.in/UTCLSDMAPI/swagger/index.html`; a frontend
build does not guarantee that all legacy screen endpoints exist in the
UTCLSDM backend.
