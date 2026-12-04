$ErrorActionPreference='Stop'
$deploy=Join-Path $PSScriptRoot 'Deploy-Frontend.ps1'
$package=Join-Path $PSScriptRoot '../../tools/Package-Frontend.ps1'
$release=('a'*40)+'-1-1'
$roots=@()
function Assert($condition,[string]$message){if(-not $condition){throw $message}}
function Site-Identity([string]$path){
    # Use the exact same Node device/inode check on Windows and Linux.
    # Directory creation/change timestamps are not portable identity checks.
    $code='const s=require("node:fs").statSync(process.argv[1],{bigint:true});process.stdout.write(`${s.dev}:${s.ino}`)'
    $identity=& node -e $code $path
    if($LASTEXITCODE -ne 0 -or -not $identity){throw 'Cannot inspect directory identity.'}
    return $identity.Trim()
}
function Snapshot([string]$directory){
    return ((Get-ChildItem -LiteralPath $directory -Recurse -Force -File | Sort-Object FullName | ForEach-Object {
        $_.FullName.Substring($directory.Length+1)+':'+(Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash
    }) -join "`n")
}
function New-Fixture {
    $root=Join-Path ([IO.Path]::GetTempPath()) ('utclsdm-deploy-test-'+[guid]::NewGuid().ToString('N'))
    $script:roots+=@($root)
    foreach($relative in @('site/assets','site/licenses','build/assets','.')){New-Item -ItemType Directory -Path (Join-Path $root $relative) -Force | Out-Null}
    Set-Content -LiteralPath (Join-Path $root 'site/index.html') -Value 'OLD FRONTEND'
    Set-Content -LiteralPath (Join-Path $root 'site/assets/old.js') -Value 'const version="old";'
    Set-Content -LiteralPath (Join-Path $root 'site/web.config') -Value '<configuration>KEEP EXACTLY</configuration>'
    Set-Content -LiteralPath (Join-Path $root 'site/licenses/vendor.lic') -Value 'existing license bytes'
    Set-Content -LiteralPath (Join-Path $root 'site/stale.txt') -Value 'must disappear'
    Set-Content -LiteralPath (Join-Path $root 'build/index.html') -Value '<!doctype html><title>UTCLSDM</title><script src="/UTCLSDM/assets/new.js"></script>'
    Set-Content -LiteralPath (Join-Path $root 'build/assets/new.js') -Value 'const api="/UTCLSDMAPI";'
    Set-Content -LiteralPath (Join-Path $root 'build/web.config') -Value 'DO NOT REPLACE SERVER CONFIG'
    & $package -Source (Join-Path $root 'build') -OutputDirectory (Join-Path $root ('releases/'+$release)) -ReleaseId $release | Out-Null
    return $root
}
function Must-Fail([scriptblock]$action,[string]$message){
    $caught=$false
    try{& $action | Out-Null}catch{$caught=$true}
    Assert $caught $message
}
try{
    $inline="& {`n"+[IO.File]::ReadAllText($deploy)+"`n} -ReleaseId '$release'"
    $parseErrors=$null;$parseTokens=$null
    $null=[Management.Automation.Language.Parser]::ParseInput($inline,[ref]$parseTokens,[ref]$parseErrors)
    Assert ($parseErrors.Count -eq 0) 'Remote inline PowerShell is invalid.'
    $root=New-Fixture
    $site=Join-Path $root 'site'
    $siteCreated=Site-Identity $site
    $config=(Get-FileHash -LiteralPath (Join-Path $site 'web.config')).Hash
    $licenseHash=(Get-FileHash -LiteralPath (Join-Path $site 'licenses/vendor.lic')).Hash
    $openIndex=[IO.File]::Open((Join-Path $site 'index.html'),[IO.FileMode]::Open,[IO.FileAccess]::Read,
        [IO.FileShare]::ReadWrite -bor [IO.FileShare]::Delete)
    try {
        & $deploy -ReleaseId $release -TestMode -TestRoot $root
    } finally {
        $openIndex.Dispose()
    }
    Assert ((Site-Identity $site) -ceq $siteCreated) 'IIS site directory was replaced instead of keeping its identity.'
    Assert ([IO.File]::ReadAllText((Join-Path $site 'index.html')).Contains('<title>UTCLSDM</title>')) 'Index was not switched.'
    Assert (Test-Path -LiteralPath (Join-Path $site 'assets/new.js')) 'New build was not activated.'
    Assert (-not(Test-Path -LiteralPath (Join-Path $site 'stale.txt'))) 'Old files survived the clean replacement.'
    Assert ((Get-FileHash -LiteralPath (Join-Path $site 'web.config')).Hash -eq $config) 'web.config changed.'
    Assert ((Get-FileHash -LiteralPath (Join-Path $site 'licenses/vendor.lic')).Hash -eq $licenseHash) 'License file changed.'
    Assert (Test-Path -LiteralPath (Join-Path $root ('releases/'+$release+'/previous/assets/old.js'))) 'Previous frontend was not retained.'
    Write-Output 'PASS: clean replacement, config, licenses and backup.'

    foreach($scenario in @('corrupt archive','archive traversal','asset hash mismatch','health failure')){
        $root=New-Fixture
        $site=Join-Path $root 'site'
        $created=Site-Identity $site
        $stage=Join-Path $root ('releases/'+$release)
        $before=Snapshot $site
        if($scenario -eq 'corrupt archive'){Add-Content -LiteralPath (Join-Path $stage 'frontend.zip') -Value 'tampered'}
        if($scenario -eq 'asset hash mismatch'){
            $manifestPath=Join-Path $stage 'artifact.json'
            $manifest=Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
            ($manifest.Files | Where-Object Path -eq 'assets/new.js').SHA256=('0'*64)
            $manifest | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $manifestPath -Encoding UTF8
        }
        if($scenario -eq 'archive traversal'){
            $zip=[IO.Compression.ZipFile]::Open((Join-Path $stage 'frontend.zip'),[IO.Compression.ZipArchiveMode]::Update)
            try{$null=$zip.CreateEntry('../escaped.txt')}finally{$zip.Dispose()}
            $manifest=Get-Content -LiteralPath (Join-Path $stage 'artifact.json') -Raw | ConvertFrom-Json
            $manifest.ZipSHA256=(Get-FileHash -LiteralPath (Join-Path $stage 'frontend.zip')).Hash
            $manifest | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $stage 'artifact.json') -Encoding UTF8
        }
        Must-Fail {& $deploy -ReleaseId $release -TestMode -TestRoot $root -FailHealthForTest:($scenario -eq 'health failure')} ('Expected rejection: '+$scenario)
        Assert ((Snapshot $site) -ceq $before) ('Previous frontend was changed: '+$scenario)
        Assert ((Site-Identity $site) -ceq $created) ('Site directory identity changed: '+$scenario)
        Assert (-not(Test-Path -LiteralPath (Join-Path $stage 'escaped.txt'))) 'Archive escaped extraction directory.'
        if($scenario -eq 'health failure'){Assert (Test-Path -LiteralPath (Join-Path $stage 'failed/assets/new.js')) 'Failed release was not isolated.'}
        Write-Output ('PASS: '+$scenario+' leaves/restores the original frontend.')
    }
    Must-Fail {& $deploy -ReleaseId $release -TestMode -TestRoot $PSScriptRoot} 'Unsafe test root was accepted.'
    $root=New-Fixture
    Set-Content -LiteralPath (Join-Path $root 'build/.env') -Value 'private=true'
    Must-Fail {& $package -Source (Join-Path $root 'build') -OutputDirectory (Join-Path $root 'rejected') -ReleaseId $release} 'Private build file was accepted.'
    Write-Output 'PASS: unsafe paths and private build files are rejected.'

    # Exercise the real deployed HTTP hashing helper, not a copied implementation.
    $source=[IO.File]::ReadAllText($deploy)
    $hashStart=$source.IndexOf('function Hash-Bytes(')
    $hashEnd=$source.IndexOf('function Http-Hash(', $hashStart)
    Assert ($hashStart -ge 0 -and $hashEnd -gt $hashStart) 'Missing HTTP hash helper.'
    . ([scriptblock]::Create($source.Substring($hashStart,$hashEnd-$hashStart)))
    $lf=[Text.Encoding]::UTF8.GetBytes("{`n  `"item`": 1`n}`n")
    $crlf=[Text.Encoding]::UTF8.GetBytes("{`r`n  `"item`": 1`r`n}`r`n")
    $changed=[Text.Encoding]::UTF8.GetBytes("{`n  `"item`": 2`n}`n")
    Assert ((Hash-Bytes $lf $false) -cne (Hash-Bytes $crlf $false)) 'Raw hashes must remain exact.'
    Assert ((Hash-Bytes $lf $true) -ceq (Hash-Bytes $crlf $true)) 'JSON line endings should be equivalent.'
    Assert ((Hash-Bytes $lf $true) -cne (Hash-Bytes $changed $true)) 'Changed JSON content must be rejected.'
    Write-Output 'PASS: live HTTP hash normalization preserves content integrity.'
}finally{
    foreach($root in $roots){
        $resolved=[IO.Path]::GetFullPath($root)
        if(-not $resolved.StartsWith([IO.Path]::GetFullPath([IO.Path]::GetTempPath()),[StringComparison]::OrdinalIgnoreCase) -or [IO.Path]::GetFileName($resolved) -notmatch '^utclsdm-deploy-test-[a-f0-9]{32}$'){throw 'Refusing unsafe fixture cleanup.'}
        Remove-Item -LiteralPath $resolved -Recurse -Force
    }
}
