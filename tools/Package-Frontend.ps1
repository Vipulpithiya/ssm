param(
    [Parameter(Mandatory=$true)][string]$Source,
    [Parameter(Mandatory=$true)][string]$OutputDirectory,
    [Parameter(Mandatory=$true)][ValidatePattern('^[a-f0-9]{40}-[0-9]+-[0-9]+$')][string]$ReleaseId
)
$ErrorActionPreference='Stop'
$sourceRoot=(Resolve-Path -LiteralPath $Source).Path
$outputRoot=[IO.Path]::GetFullPath($OutputDirectory)
if($outputRoot.StartsWith($sourceRoot+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Package output must be outside the build directory.'}
if(-not(Test-Path -LiteralPath (Join-Path $sourceRoot 'index.html'))){throw 'Frontend index.html is missing.'}
$indexHtml=[IO.File]::ReadAllText((Join-Path $sourceRoot 'index.html'))
if(-not $indexHtml.Contains('<title>UTCLSDM</title>') -or -not $indexHtml.Contains('/UTCLSDM/assets/')){
    throw 'Refusing to package a build that is not for /UTCLSDM/.'
}
$items=@(Get-ChildItem -LiteralPath $sourceRoot -Recurse -Force)
if($items | Where-Object {$_.Attributes -band [IO.FileAttributes]::ReparsePoint}){throw 'Linked build files are not allowed.'}
$files=@($items | Where-Object {-not $_.PSIsContainer} | Sort-Object FullName)
$usesUtclApi=$false
$manifestFiles=@(foreach($file in $files){
    $relative=$file.FullName.Substring($sourceRoot.Length+1).Replace('\','/')
    if($relative -match '(?i)(^|/)\.env(?:\.|$)|\.(sql|ps1|pfx|pem|exe|dll)$'){throw 'Non-frontend or private file found in build output.'}
    if($file.Extension -eq '.js'){
        $javascript=[IO.File]::ReadAllText($file.FullName)
        if($javascript.Contains('/UTCLSDMAPI')){$usesUtclApi=$true}
    }
    [pscustomobject]@{Path=$relative;SHA256=(Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash}
})
if(-not $usesUtclApi){throw 'The compiled frontend does not use /UTCLSDMAPI.'}
if(Test-Path -LiteralPath $outputRoot){throw 'Package output must be a new directory.'}
New-Item -ItemType Directory -Path $outputRoot | Out-Null
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=Join-Path $outputRoot 'frontend.zip'
[IO.Compression.ZipFile]::CreateFromDirectory($sourceRoot,$zip,[IO.Compression.CompressionLevel]::Optimal,$false)
[pscustomobject]@{
    ReleaseId=$ReleaseId
    ZipSHA256=(Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash
    Files=$manifestFiles
} | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $outputRoot 'artifact.json') -Encoding UTF8
Write-Output ('Packaged '+$manifestFiles.Count+' frontend files.')
