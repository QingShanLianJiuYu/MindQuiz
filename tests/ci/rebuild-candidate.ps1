#Requires -Version 7.2
[CmdletBinding()]
param(
    [ValidateSet('five', 'six', 'v32')]
    [string]$Scope = 'five',
    [string]$OldNodeDirectory
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$entry = Join-Path $PSScriptRoot '../../scripts/candidate-delivery/Rebuild-MindQuiz.ps1'
$source = '701c70cc186b18042b577855dd80caa016b2f43a'
$profiles = Get-Content (Join-Path $PSScriptRoot '../../docs/evidence/v34/profiles.json') -Raw | ConvertFrom-Json
$expected = $profiles.profiles | Where-Object name -CEQ $Scope
if ($profiles.commit -cne $source -or @($expected).Count -ne 1) { throw 'Pinned source or scope mismatch.' }

function Assert-Refused([hashtable]$Options, [string]$Pattern) {
    try {
        $null = & $entry @Options -CheckOnly
    } catch {
        if ("$($_.FullyQualifiedErrorId) $_" -notmatch $Pattern) { throw }
        return
    }
    throw "Expected rejection matching $Pattern."
}

Assert-Refused @{ Scope = 'unreviewed' } 'ParameterArgumentValidationError'
$oldGit = $env:GIT_WORK_TREE
$oldMode = $env:NODE_ENV
$oldPath = $env:PATH
try {
    $env:GIT_WORK_TREE = $PSScriptRoot
    Assert-Refused @{} 'independent terminal without GIT_WORK_TREE'
    $env:GIT_WORK_TREE = $oldGit
    $env:NODE_ENV = 'production'
    Assert-Refused @{} 'production environment'
    $env:NODE_ENV = $oldMode
    $env:PATH = $PSScriptRoot
    Assert-Refused @{} 'Missing executable: git'
    if ($OldNodeDirectory) {
        $env:PATH = $OldNodeDirectory + [IO.Path]::PathSeparator + $oldPath
        Assert-Refused @{} 'Node.js 22 or later'
    }
} finally {
    $env:PATH = $oldPath
    $env:GIT_WORK_TREE = $oldGit
    $env:NODE_ENV = $oldMode
}

# Exercise the actual foreground PowerShell path. No external artifact, upload or repository changes.
$start = [Diagnostics.ProcessStartInfo]::new((Get-Process -Id $PID).Path)
$start.UseShellExecute = $false
$start.RedirectStandardOutput = $true
foreach ($arg in '-NoProfile', '-NonInteractive', '-File', $entry) { $start.ArgumentList.Add($arg) }
if ($Scope -ne 'five') {
    $start.ArgumentList.Add('-Scope')
    $start.ArgumentList.Add($Scope)
}
$process = [Diagnostics.Process]::Start($start)
try {
    $log = [Collections.Generic.List[string]]::new()
    do {
        $pending = $process.StandardOutput.ReadLineAsync()
        if (-not $pending.Wait(300000)) { throw 'Timed out waiting for the rebuild.' }
        $line = $pending.Result
        if ($null -eq $line) { throw 'Rebuild ended without a loopback URL.' }
        $log.Add($line)
    } until ($line -match '^http://127\.0\.0\.1:\d+/candidate/$')
    $url = $line
    $origin = ([uri]$url).GetLeftPart([UriPartial]::Authority)
    if ($log[0] -notlike "*/ $Scope / $source" -or
        $log -cnotcontains "Manifest SHA-256: $($expected.manifest_sha256)" -or
        -not ($log -cmatch '^ZIP SHA-256: [a-f0-9]{64}$') -or
        -not ($log -clike "Verified $($expected.catalog.Count) tests and $($expected.file_count) files in *")) {
        throw 'Scope, source or digest mismatch.'
    }
    $catalog = Invoke-WebRequest -Uri $url -NoProxy -TimeoutSec 8
    if ($catalog.StatusCode -ne 200 -or $catalog.Headers['Content-Security-Policy'] -notmatch "connect-src 'none'") {
        throw 'Expected an isolated local catalog.'
    }
    $foreign = Invoke-WebRequest -Uri $url -Headers @{ Host = 'foreign.invalid' } -NoProxy -SkipHttpErrorCheck -TimeoutSec 8
    $post = Invoke-WebRequest -Uri $url -Method Post -NoProxy -SkipHttpErrorCheck -TimeoutSec 8
    if ($foreign.StatusCode -ne 403 -or $post.StatusCode -ne 405) { throw 'Loopback request guards failed.' }
    foreach ($file in 'receipt.json', 'start.mjs', 'scripts/candidate-delivery/Rebuild-MindQuiz.ps1') {
        $denied = Invoke-WebRequest -Uri "$origin/$file" -NoProxy -SkipHttpErrorCheck -TimeoutSec 8
        if ($denied.StatusCode -ne 404) { throw "Private file exposed: $file" }
    }
    [ordered]@{
        check = 'owner foreground rebuild'; os = [Environment]::OSVersion.VersionString
        pwsh = $PSVersionTable.PSVersion.ToString(); source = $source; scope = $Scope
        manifestSha256 = $expected.manifest_sha256; files = $expected.file_count
        zipSha256 = ($log -cmatch '^ZIP SHA-256: ')[0].Split(' ')[-1]
        rejected = @('unreviewed', 'GIT_WORK_TREE', 'production', 'missing Git')
        oldNodeChecked = [bool]$OldNodeDirectory
        loopback = '127.0.0.1'; home = $catalog.StatusCode; foreignHost = $foreign.StatusCode
        post = $post.StatusCode; privateFiles = 404
    } | ConvertTo-Json -Compress
} finally {
    if (-not $process.HasExited) { $process.Kill($true) }
    $process.WaitForExit()
    $process.Dispose()
}
