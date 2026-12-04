# Automatic frontend deployment

`.github/workflows/frontend-deploy.yml` verifies pull requests and deploys every successful push to `main`. Main's existing review rules still apply. **No database commands or API mutations run.**

The workflow runs deployment fixture tests, React Doctor, typecheck, unit tests, a production build, performance budgets, npm audit and browser tests with mocked authentication. Live-login credentials are deliberately unset. It packages only `dist/`, with a file/hash manifest.

## GitHub Secrets

- Environment `production`, restricted to branch `main`: `SSH_HOST`, `SSH_USERNAME`, `SSH_PASSWORD`, `SSH_KNOWN_HOSTS`.

SSH credentials never enter the build or browser assets. SSH verifies the server's pinned Ed25519 host key. The script is streamed through SSH standard input to avoid the Windows command-line length limit. The current host is `103.96.18.237`, user `Administrator`, port 22. Update the pinned secret only after independently verifying a host-key change.

## Deployment

The only live destination is `D:\citl.co.in\Apps\CITLSSM` on `VPR-SERVER`. Each run uses a new staging directory at `D:\citl.co.in\DeployStaging\<commit>-<run>-<attempt>`.

Before activation, the server checks the archive and every file, rejects unsafe paths and copies existing `web.config` and license files into the candidate byte-for-byte. Files named `web.config`, paths containing `license`/`licence`, and `.lic`/`.licx` files are preserved.

The script verifies that IIS pool `citlssm` belongs only to `/ssm`, stops that pool briefly, moves the old directory to staging `previous`, and activates the complete candidate. Other old files are absent from the new live directory. It starts the pool and checks public asset hashes and SPA routes over HTTPS. Failed activation or health checks restore `previous`; the rejected candidate remains in `failed`. IIS site settings, API files, SQL and server execution policy remain untouched.

Successful runs leave `deployment-result.json` and the prior frontend in staging. Backups are retained outside the website; monitor disk space and remove obsolete release directories separately. Re-run the workflow from `main` to deploy again; each attempt has a distinct release directory.

Run `powershell.exe -NoProfile -File deploy/iis/Test-FrontendDeployment.ps1` locally to test replacement, preservation, corrupt archives, traversal rejection, asset hash mismatch and rollback using disposable folders only.
