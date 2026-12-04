param(
    [Parameter(Mandatory=$true)][ValidatePattern('^[a-f0-9]{40}-[0-9]+-[0-9]+$')][string]$ReleaseId,
    [switch]$TestMode,
    [string]$TestRoot,
    [switch]$FailHealthForTest
)
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
if($TestMode){
    $root=[IO.Path]::GetFullPath($TestRoot).TrimEnd([IO.Path]::DirectorySeparatorChar)
    $temp=[IO.Path]::GetFullPath([IO.Path]::GetTempPath())
    if(-not $root.StartsWith($temp,[StringComparison]::OrdinalIgnoreCase) -or [IO.Path]::GetFileName($root) -notmatch '^utclsdm-deploy-test-[a-f0-9]{32}$'){throw 'Invalid isolated test root.'}
    $target=Join-Path $root 'site';$stagingRoot=Join-Path $root 'releases'
}else{
    if($TestRoot -or $FailHealthForTest){throw 'Test options require isolated test mode.'}
    if($env:COMPUTERNAME -ne 'VPR-SERVER'){throw 'Wrong deployment server.'}
    $target='D:\citl.co.in\Apps\CITLUTCL';$stagingRoot='D:\citl.co.in\DeployStaging'
}
$stage=Join-Path $stagingRoot $ReleaseId
$candidate=Join-Path $stage 'candidate';$backup=Join-Path $stage 'previous';$failed=Join-Path $stage 'failed'
$pool='citlrootpool';$backupReady=$false;$http=$null
function Child-Path([string]$parent,[string]$relative){
    if([string]::IsNullOrWhiteSpace($relative) -or [IO.Path]::IsPathRooted($relative)){throw 'Invalid relative deployment path.'}
    $path=[IO.Path]::GetFullPath((Join-Path $parent $relative))
    if(-not $path.StartsWith($parent+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Deployment path escaped its directory.'}
    return $path
}
function Hash-Bytes([byte[]]$bytes,[bool]$normalizeJson=$false){
    if($normalizeJson){
        # Linux checkout uses LF; existing Windows/IIS responses may use CRLF.
        # Normalize only line endings, not JSON values or field ordering.
        $text=[Text.Encoding]::UTF8.GetString($bytes).Replace("`r`n","`n").Replace("`r","`n")
        $bytes=[Text.Encoding]::UTF8.GetBytes($text)
    }
    $sha=[Security.Cryptography.SHA256]::Create()
    try{return ([BitConverter]::ToString($sha.ComputeHash($bytes))).Replace('-','')}finally{$sha.Dispose()}
}
function Copy-ExceptIndex([string]$source,[string]$destination){
    foreach($file in Get-ChildItem -LiteralPath $source -Recurse -Force -File){
        $relative=$file.FullName.Substring($source.Length+1).Replace('\','/')
        if($relative -ieq 'index.html' -or $relative -ieq 'web.config'){continue}
        $path=Child-Path $destination $relative
        $parent=Split-Path -Parent $path
        if(-not(Test-Path -LiteralPath $parent)){New-Item -ItemType Directory -Path $parent -Force | Out-Null}
        Copy-Item -LiteralPath $file.FullName -Destination $path -Force
    }
}
function Switch-Index([string]$source,[string]$destination){
    $index=Child-Path $destination 'index.html'
    $pending=Child-Path $destination ('index.pending-'+[guid]::NewGuid().ToString('N'))
    $displaced=Child-Path $destination ('index.displaced-'+[guid]::NewGuid().ToString('N'))
    Copy-Item -LiteralPath (Child-Path $source 'index.html') -Destination $pending
    try {
        if(Test-Path -LiteralPath $index){
            # Keep the IIS directory identity stable; this replaces just the
            # watched file atomically and invalidates its stale file handle.
            [IO.File]::Replace($pending,$index,$displaced)
        } else {
            Move-Item -LiteralPath $pending -Destination $index
        }
    } finally {
        if(Test-Path -LiteralPath $pending){Remove-Item -LiteralPath $pending -Force}
        if(Test-Path -LiteralPath $displaced){Remove-Item -LiteralPath $displaced -Force}
    }
}
function Remove-Extras([string]$directory,[string]$source){
    $wanted=[Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    foreach($file in Get-ChildItem -LiteralPath $source -Recurse -Force -File){
        $relative=$file.FullName.Substring($source.Length+1).Replace('\','/')
        [void]$wanted.Add($relative)
    }
    foreach($file in @(Get-ChildItem -LiteralPath $directory -Recurse -Force -File)){
        $relative=$file.FullName.Substring($directory.Length+1).Replace('\','/')
        if(-not $wanted.Contains($relative)){Remove-Item -LiteralPath $file.FullName -Force}
    }
    foreach($folder in @(Get-ChildItem -LiteralPath $directory -Recurse -Force -Directory | Sort-Object FullName -Descending)){
        if(-not @(Get-ChildItem -LiteralPath $folder.FullName -Force).Count){
            Remove-Item -LiteralPath $folder.FullName -Force
        }
    }
}
function Http-Hash([string]$relative){
    $url='https://www.citl.co.in/UTCLSDM/'+$relative+'?deployment='+$ReleaseId
    $response=$http.GetAsync($url).GetAwaiter().GetResult()
    try{
        [void]$response.EnsureSuccessStatusCode()
        $bytes=$response.Content.ReadAsByteArrayAsync().GetAwaiter().GetResult()
        return Hash-Bytes $bytes ($relative -match '(?i)\.json$')
    }finally{$response.Dispose()}
}
if(-not(Test-Path -LiteralPath $target -PathType Container)){throw 'Existing frontend directory is required.'}
if((Get-Item -LiteralPath $target).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Frontend directory must not be a link.'}
foreach($path in @($candidate,$backup,$failed)){
    if(-not [IO.Path]::GetFullPath($path).StartsWith($stage+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase) -or (Test-Path -LiteralPath $path)){throw 'Invalid release directories.'}
}
$manifest=Get-Content -LiteralPath (Join-Path $stage 'artifact.json') -Raw | ConvertFrom-Json
if($manifest.ReleaseId -cne $ReleaseId){throw 'Invalid release manifest.'}
$zip=Join-Path $stage 'frontend.zip'
if((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $manifest.ZipSHA256){throw 'Archive hash mismatch.'}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive=[IO.Compression.ZipFile]::OpenRead($zip)
try{foreach($entry in $archive.Entries){$null=Child-Path $candidate $entry.FullName}}finally{$archive.Dispose()}
[IO.Compression.ZipFile]::ExtractToDirectory($zip,$candidate)
$expected=@{}
foreach($file in $manifest.Files){
    $path=Child-Path $candidate $file.Path
    if($expected.ContainsKey($file.Path)){throw 'Duplicate manifest path.'}
    $expected[$file.Path]=$file.SHA256
    if((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $file.SHA256){throw ('Build hash mismatch: '+$file.Path)}
}
if(@(Get-ChildItem -LiteralPath $candidate -Recurse -Force -File).Count -ne $expected.Count -or -not $expected.ContainsKey('index.html')){throw 'Unexpected frontend files.'}
if(@(Get-ChildItem -LiteralPath $target -Recurse -Force | Where-Object {$_.Attributes -band [IO.FileAttributes]::ReparsePoint}).Count){
    throw 'Existing site contains a linked file or directory; refusing to follow it.'
}
$preserved=@(Get-ChildItem -LiteralPath $target -Recurse -Force -File | Where-Object {$_.Name -ieq 'web.config' -or $_.FullName.Substring($target.Length+1) -match '(?i)licen[cs]e|\.licx?$'} | ForEach-Object {
    $relative=$_.FullName.Substring($target.Length+1).Replace('\','/')
    $path=Child-Path $candidate $relative
    $parent=Split-Path -Parent $path
    if(-not(Test-Path -LiteralPath $parent)){New-Item -ItemType Directory -Path $parent -Force | Out-Null}
    Copy-Item -LiteralPath $_.FullName -Destination $path -Force
    $hash=(Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash
    $expected[$relative]=$hash
    [pscustomobject]@{Path=$relative;SHA256=$hash}
})
if(-not($preserved | Where-Object {$_.Path -ieq 'web.config'})){throw 'Existing web.config is required.'}
if(-not $TestMode){
    Import-Module WebAdministration
    $apps=@(Get-WebApplication -Site 'citl.co.in' | Where-Object {$_.path -ieq '/utclsdm'})
    if($apps.Count -ne 1 -or $apps[0].applicationPool -ine $pool -or $apps[0].physicalPath -ine $target){throw 'UTCLSDM IIS application mapping does not match the authorized target.'}
    if((Get-Website -Name 'citl.co.in').State -ne 'Started'){throw 'IIS website is not started.'}
    if((Get-WebAppPoolState -Name $pool).Value -ne 'Started'){throw 'Frontend pool is not started.'}
    Set-Acl -LiteralPath $candidate -AclObject (Get-Acl -LiteralPath $target)
}
try{
    foreach($file in $preserved){if((Get-FileHash -LiteralPath (Child-Path $target $file.Path) -Algorithm SHA256).Hash -ne $file.SHA256){throw 'Preserved file changed while staging.'}}
    # Retain the existing IIS directory identity. Renaming the entire live
    # directory can leave IIS serving cached handles to the previous index.
    # The API shares this pool, so recycling the pool is never an option.
    Copy-Item -LiteralPath $target -Destination $backup -Recurse -Force
    foreach($old in Get-ChildItem -LiteralPath $target -Recurse -Force -File){
        $relative=$old.FullName.Substring($target.Length+1).Replace('\','/')
        if((Get-FileHash -LiteralPath (Child-Path $backup $relative) -Algorithm SHA256).Hash -ne (Get-FileHash -LiteralPath $old.FullName -Algorithm SHA256).Hash){
            throw ('Previous release backup mismatch: '+$relative)
        }
    }
    $backupReady=$true
    # New hashed assets are installed before the new HTML points to them.
    Copy-ExceptIndex $candidate $target
    Switch-Index $candidate $target
    foreach($relative in $expected.Keys){if((Get-FileHash -LiteralPath (Child-Path $target $relative) -Algorithm SHA256).Hash -ne $expected[$relative]){throw 'Deployed file hash mismatch.'}}
    if(-not $TestMode){
        Add-Type -AssemblyName System.Net.Http
        $handler=[System.Net.Http.HttpClientHandler]::new()
        $handler.AutomaticDecompression=[System.Net.DecompressionMethods]::GZip -bor [System.Net.DecompressionMethods]::Deflate
        $http=[System.Net.Http.HttpClient]::new($handler);$http.Timeout=[TimeSpan]::FromSeconds(20)
        $http.DefaultRequestHeaders.Add('Cache-Control','no-cache')
        # Check the new index first. Do not report a successful deployment
        # while the public site still serves the previous HTML.
        foreach($file in @($manifest.Files | Sort-Object @{Expression={if($_.Path -eq 'index.html'){0}else{1}}},Path)){
            if($file.Path -like '.vite/*' -or $file.Path -in $preserved.Path){continue}
            $expectedHttpHash=$file.SHA256
            if($file.Path -match '(?i)\.json$'){
                $expectedHttpHash=Hash-Bytes ([IO.File]::ReadAllBytes((Child-Path $target $file.Path))) $true
            }
            $matched=$false
            $observedHash='unavailable'
            $maxAttempts=if($file.Path -eq 'index.html'){15}else{5}
            for($attempt=1;$attempt -le $maxAttempts;$attempt++){
                try{$observedHash=Http-Hash $file.Path;$matched=($observedHash -eq $expectedHttpHash)}
                catch{$matched=$false;$observedHash=$_.Exception.Message}
                if($matched){break}
                if($attempt -lt $maxAttempts){Start-Sleep -Seconds 2}
            }
            if(-not $matched){
                throw ('Live asset mismatch after verification retries: '+$file.Path+' expected '+$expectedHttpHash+' received '+$observedHash)
            }
        }
        foreach($route in @('login','','DataGrid?QString=010907-04','Administration/Security/Roles')){
            # Existing query parameters are irrelevant for the static SPA fallback.
            $route=$route.Split('?')[0]
            if((Http-Hash $route) -ne $expected['index.html']){throw 'Live SPA response differs from the build.'}
        }
    }
    if($FailHealthForTest){throw 'Simulated health failure.'}
    # Remove stale files only after the new index and its assets pass HTTP
    # verification. Browser sessions still using old JS had time to refresh.
    Remove-Extras $target $candidate
    if(@(Get-ChildItem -LiteralPath $target -Recurse -Force -File).Count -ne $expected.Count){
        throw 'Stale or unexpected deployed files.'
    }
    [pscustomobject]@{Release=$ReleaseId;Status='Deployed';Files=$expected.Count;Preserved=$preserved;Backup=$backup} | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $stage 'deployment-result.json') -Encoding UTF8
    Write-Output ('Deployed '+$expected.Count+' frontend files; configuration and licenses preserved.')
}catch{
    $failure=$_.Exception.Message
    if($backupReady){
        # Do not rename the IIS directory during rollback either. Keep a
        # diagnostic copy of the failed candidate before restoring files.
        if(-not(Test-Path -LiteralPath $failed)){
            Copy-Item -LiteralPath $target -Destination $failed -Recurse -Force
        }
        Copy-ExceptIndex $backup $target
        Copy-Item -LiteralPath (Child-Path $backup 'web.config') -Destination (Child-Path $target 'web.config') -Force
        Switch-Index $backup $target
        Remove-Extras $target $backup
        foreach($old in Get-ChildItem -LiteralPath $backup -Recurse -Force -File){
            $relative=$old.FullName.Substring($backup.Length+1).Replace('\','/')
            if((Get-FileHash -LiteralPath (Child-Path $target $relative) -Algorithm SHA256).Hash -ne (Get-FileHash -LiteralPath $old.FullName -Algorithm SHA256).Hash){
                throw ('Rollback file mismatch: '+$relative+'; original failure: '+$failure)
            }
        }
    }
    throw ('Deployment failed; previous frontend retained/restored: '+$failure)
}finally{
    if($http){$http.Dispose()}
}
