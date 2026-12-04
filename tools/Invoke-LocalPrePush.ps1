param(
    # Installed dependencies can be reused for a quick manual repeat; the Git hook
    # always performs npm ci against the lockfile.
    [switch]$SkipNpmCi,
    [switch]$RequireClean
)

$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$oldLocation=(Get-Location).Path
$packageDir=$null

function Checked([string]$name,[scriptblock]$step) {
    Write-Output ("PREFLIGHT: "+$name)
    & $step
    if($LASTEXITCODE -ne 0){throw ("Local pre-push check failed: "+$name+" (exit "+$LASTEXITCODE+")")}
}

try {
    Set-Location -LiteralPath $root
    if((git rev-parse --show-toplevel).Replace('\','/') -ine $root.Replace('\','/')){
        throw 'Preflight requires the intended Git workspace.'
    }
    if((git branch --show-current) -ne 'main'){throw 'Preflight requires the main branch.'}
    if($RequireClean -and ((git status --porcelain).Length -ne 0)){
        throw 'Commit changes before pushing; tests must match the exact committed source.'
    }
    Checked 'Git working changes have no whitespace errors' {git diff --check}
    Checked 'Git staged changes have no whitespace errors' {git diff --cached --check}
    $envTracked=@(git ls-files --cached -- '.env' '.env.*')
    if($envTracked.Count){throw 'Environment files are tracked in Git.'}
    git check-ignore --quiet .env.local
    if($LASTEXITCODE -ne 0){throw 'Private .env.local is not ignored.'}

    $bash=(Get-Command bash -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Source)
    if(-not $bash -and $IsWindows){
        $candidate='C:\Program Files\Git\bin\bash.exe'
        if(Test-Path -LiteralPath $candidate){$bash=$candidate}
    }
    if(-not $bash){throw 'Git Bash is required for the SSH transport test.'}

    Checked 'IIS clean swap, rollback, security and JSON hash tests' {
        & (Join-Path $PSScriptRoot '../deploy/iis/Test-FrontendDeployment.ps1')
    }
    Checked 'SSH deployment Bash syntax' {
        & $bash -n tools/Deploy-FrontendOverSsh.sh
    }
    Checked 'SSH master multiplexing, reset simulation, cleanup and one-shot activation' {
        & $bash tools/Test-FrontendSsh.sh
    }

    if(-not $SkipNpmCi){Checked 'Reinstall exact npm lockfile' {npm ci}}
    Checked 'React Doctor' {npm run doctor}
    Checked 'Oxlint, TypeScript, unit tests, Vite build and performance budgets' {npm run check}
    Checked 'Dependency security audit' {npm run security:audit}
    Checked 'Full Playwright browser suite' {npx playwright test --workers=2}

    $html=[IO.File]::ReadAllText((Join-Path $root 'dist/index.html'))
    if(-not $html.Contains('<title>UTCLSDM</title>') -or -not $html.Contains('/UTCLSDM/assets/')){
        throw 'Build does not target UTCLSDM.'
    }
    $packageDir=Join-Path $root ('output/prepush-'+[guid]::NewGuid().ToString('N'))
    Write-Output 'PREFLIGHT: Create and validate real release ZIP'
    & (Join-Path $root 'tools/Package-Frontend.ps1') -Source dist -OutputDirectory $packageDir -ReleaseId (('a'*40)+'-1-1')
    if(-not $?){throw 'Failed to package real release.'}
    $manifest=Get-Content -LiteralPath (Join-Path $packageDir 'artifact.json') -Raw | ConvertFrom-Json
    $buildFileCount=@(Get-ChildItem -LiteralPath (Join-Path $root 'dist') -Recurse -Force -File).Count
    if($manifest.Files.Count -ne $buildFileCount -or $manifest.ZipSHA256 -cne (Get-FileHash (Join-Path $packageDir 'frontend.zip') -Algorithm SHA256).Hash){
        throw 'Release manifest does not match the package.'
    }
    if($RequireClean -and ((git status --porcelain).Length -ne 0)){
        throw 'Source changed during pre-push tests; refusing to push unverified commit.'
    }
    Write-Output 'LOCAL_PREPUSH_ALL_CHECKS_PASSED'
}finally{
    if($packageDir -and (Test-Path -LiteralPath $packageDir)){
        if($packageDir.StartsWith((Join-Path $root 'output')+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){
            Remove-Item -LiteralPath $packageDir -Recurse -Force
        }
    }
    Set-Location -LiteralPath $oldLocation
}
