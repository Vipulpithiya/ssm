# VPR frontend deployment

Deployed successfully on 2026-10-29 (IST), using Remote Desktop Commander.

- Device: VPR-SERVER.
- Live location: `D:\citl.co.in\Apps\CITLSSM`.
- Live URL: https://www.citl.co.in/ssm/login
- Release: `SSM_20261028_220709_Frontend`.
- Completed UTC: 2026-10-28T22:13:58.7190864Z.
- Package SHA-256: `F7C270D6C65BA5C41A52689F876631009291720B8FC42BD3EF086157EFDC4274`.

## Scope and preservation

The complete 104-file production build replaced the frontend directory in one folder swap. The live directory contains those files plus the original web.config (105 files). No old build assets were copied into the fresh release. No database or API changes, credential changes, server package installation, or global IIS restart were performed. Only the exclusive `citlssm` application pool was stopped and started during activation.

- Existing web.config retained byte-for-byte: SHA-256 `4D56C3E2C21AE4C8D3858D70EC511B8C5FE654955F444E0A432F3467C92528EF`.
- No standalone license file was present. The existing bundled UI license matches the new build; fingerprint `276af25dde8ebdd8891ec2f3f8c51b14b268a4a13eefac8d7b85ac46f5b5e5c6`.
- Directory access controls were copied from the previous frontend.
- The server's PowerShell execution policy was not changed. The saved activation commands were executed inline through the authorized remote session.

## Verification

- Fresh `npm run verify`: exit 0; 121 unit tests, 51 browser tests, one live-login test skipped, zero npm audit vulnerabilities. React Doctor exits 0 with 16 existing application-code warnings outside this deployment scope.
- All 104 deployed build files match the package SHA-256 manifest.
- All 103 public static files fetched over HTTPS match their build hashes; the build-only .vite manifest was excluded from HTTP checks.
- Login, application root, DataGrid and Roles SPA routes return HTTP 200 with the new index.html.
- Live Login renders with no browser console errors.
- Frontend application pool is Started; preserved web.config hashes match in both live and backup directories.
- Production sign-in, Save, Delete and password changes were not executed, preserving the no-database-write boundary.

## Rollback

The complete previous frontend (105 files) is retained at:

`D:\citl.co.in\DeployStaging\SSM_20261028_220709_Frontend\previous`

The package, hash manifest, preserved-file manifest, activation commands and deployment result are alongside that directory. Activation automatically restores the previous directory if its file, pool or initial Login verification fails. No rollback was needed. For a later rollback, stop only `citlssm`, move the current target to a new unused recovery directory, move `previous` back to the exact live location, start `citlssm`, and verify Login and assets. Do not delete either release or change the database.

Generated evidence is retained locally under `output/releases/SSM_20261028_220709_Frontend/` and excluded from Git: `artifact.json`, `http-verification.json`, `live-login.jpg` and the deployment archive. The complete release-gate log is `output/deploy-frontend-verify.log`.
