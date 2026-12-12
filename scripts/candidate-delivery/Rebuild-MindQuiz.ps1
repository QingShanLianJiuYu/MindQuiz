#Requires -Version 7.2
<#
.SYNOPSIS
    Rebuild a pinned local candidate in a fresh directory and start the local launcher.
.EXAMPLE
    ./Rebuild-MindQuiz.ps1 -Scope five
.EXAMPLE
    ./Rebuild-MindQuiz.ps1 -Scope night-shop
.EXAMPLE
    ./Rebuild-MindQuiz.ps1 -Scope workbench
.EXAMPLE
    ./Rebuild-MindQuiz.ps1 -Scope v32 -CheckOnly
#>
[CmdletBinding()]
param(
    [ValidateSet('five', 'six', 'v32', 'night-shop', 'resume-task', 'workbench', IgnoreCase = $false)]
    [string]$Scope = 'five',
    [switch]$CheckOnly
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# Pin both the source and the static bytes. Never follow a moving branch.
$commit = '11831eade4ee9c75928e7d637a6e4c0b1effb2c9'
$repository = 'https://github.com/QingShanLianJiuYu/MindQuiz.git'
$lock = '90098fb7c2ed373834372de3ebf1e8702dbf5ffe9c5d2cff8be57df92a6d7258'
$expected = @{
    five = @{ Count = 5;  Files = 46; Digest = 'b2d47feff3ffbd12e33c291e647a0fdd36452bf9e1da9bbaa846fedb713fd8e4' }
    six  = @{ Count = 6;  Files = 52; Digest = '3c53807efd82e2ab24b2f6148b5179fd0fa7bd958a65b76b62a0939b89dbc10f' }
    v32  = @{ Count = 12; Files = 92; Digest = '1224a6d793453b9aebd2bcbda87154152b8ede6f1ade2372b9d129edb8b06904' }
    'resume-task' = @{ Count = 1; Files = 20; Digest = '66e8265fe64cf2de6b14b4eb9afa528a428e97876122a3697ac9db90068efb14' }
    'night-shop' = @{ Count = 1; Files = 22; Digest = '9013897937b4f5484474a6d2aa4237450eb95d1988956f586de49de522ad476f' }
}

function Resolve-MindQuizTool([string]$Name) {
    $tool = Get-Command -Name $Name -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $tool) { throw "Missing executable: $Name. See docs/RC15.md." }
    return $tool.Source
}

function Invoke-MindQuizTool([string]$Program, [string[]]$Arguments) {
    & $Program @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Program failed (exit $LASTEXITCODE)." }
}

if ($env:NODE_ENV -eq 'production') { throw 'Local review only. Refusing a production environment.' }
foreach ($variable in 'GIT_DIR', 'GIT_COMMON_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY') {
    if (Test-Path "Env:$variable") { throw "Open an independent terminal without $variable." }
}
$git = Resolve-MindQuizTool git
$node = Resolve-MindQuizTool node
$null = Resolve-MindQuizTool tar
if ($IsWindows) {
    $npm = Join-Path (Split-Path $node -Parent) 'node_modules/npm/bin/npm-cli.js'
    if (-not (Test-Path -LiteralPath $npm -PathType Leaf)) { throw 'Node.js with bundled npm is required.' }
} else {
    $null = Resolve-MindQuizTool zip
    $npm = Resolve-MindQuizTool npm
}
$gitVersion = Invoke-MindQuizTool $git @('--version')
$nodeVersion = Invoke-MindQuizTool $node @('--version')
if ($nodeVersion -notmatch '^v(\d+)\.' -or [int]$Matches[1] -lt 22) { throw 'Node.js 22 or later is required.' }
Write-Host "$gitVersion / Node.js $nodeVersion / $Scope / $commit"

# Node resolves short Windows temp paths exactly as the original packager does.
$root = Invoke-MindQuizTool $node @('-e', @'
const fs = require('node:fs')
const dir = fs.realpathSync.native(require('node:os').tmpdir())
console.log(fs.mkdtempSync(require('node:path').join(dir, 'mindquiz-')))
'@)
Write-Host "Private working directory (remove manually after closing the preview): $root"
$source = Join-Path $root 'source'
$delivery = Join-Path $root 'delivery'
$unpacked = Join-Path $root 'preview'
$hooks = Join-Path $root 'empty-hooks'
$null = New-Item -ItemType Directory -Path $hooks
$null = Invoke-MindQuizTool $git @('init', '--quiet', "--template=$hooks", $source)
Push-Location -LiteralPath $source
try {
    $options = @('--no-replace-objects', '-c', "core.hooksPath=$hooks")
    # Keep Git archive in the provenance subprocess byte-identical on Windows.
    Invoke-MindQuizTool $git @('config', '--local', 'core.autocrlf', 'false')
    Write-Host 'Downloading the pinned source from GitHub...'
    Invoke-MindQuizTool $git ($options + @('fetch', '--quiet', '--no-tags', '--depth=1', $repository, $commit))
    if ((Invoke-MindQuizTool $git ($options + @('rev-parse', '--verify', 'FETCH_HEAD^{commit}'))) -cne $commit) {
        throw 'Fetched revision differs from the trusted commit.'
    }
    Invoke-MindQuizTool $git ($options + @('checkout', '--quiet', '--detach', $commit))
    if ((Invoke-MindQuizTool $git ($options + @('rev-parse', '--verify', 'HEAD^{commit}'))) -cne $commit -or
        (Get-FileHash -LiteralPath 'scripts/candidate-build/package-lock.json' -Algorithm SHA256).Hash -ine $lock) {
        throw 'Unexpected source or build lock.'
    }
    $install = @('ci', '--prefix', 'scripts/candidate-build', '--include=dev', '--ignore-scripts',
        '--no-audit', '--no-fund', '--no-update-notifier', '--cache', (Join-Path $root 'npm-cache'))
    if ($IsWindows) {
        $null = Invoke-MindQuizTool $node (@($npm) + $install)
    } else {
        $null = Invoke-MindQuizTool $npm $install
    }
    Write-Host 'Building and independently checking the static files...'
    # Authoring and standalone drafts never enter the packaged catalog.
    if ($Scope -in 'workbench', 'night-shop', 'resume-task') {
        if ($Scope -eq 'workbench') {
            $target = $expected.v32
            $build = 'scripts/build-internal-candidate.mjs'
            $null = Invoke-MindQuizTool $node @($build, '--internal-v32', $unpacked)
            $null = Invoke-MindQuizTool $node @($build, '--verify-internal-v32', $unpacked)
            $launch = @('scripts/serve-content-inspector.mjs', 'v32', $unpacked)
        } else {
            $target = $expected[$Scope]
            $build = 'scripts/build-workbench-candidate.mjs'
            $null = Invoke-MindQuizTool $node @($build, "scripts/content-workbench/examples/$Scope.json", $unpacked)
            $null = Invoke-MindQuizTool $node @($build, '--verify', $unpacked)
            $launch = @($build, '--serve', $unpacked)
        }
        $path = Join-Path $unpacked 'internal-manifest.json'
        $digest = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
        $manifest = Get-Content -Raw -LiteralPath $path | ConvertFrom-Json
        if ($digest -cne $target.Digest -or $manifest.testIds.Count -ne $target.Count -or
            ($manifest.files.Count + 1) -ne $target.Files -or
            ($Scope -ne 'workbench' -and $manifest.testIds[0] -cne $Scope)) {
            throw 'Isolated preview does not match the trusted scope or SHA-256.'
        }
        Write-Host "Manifest SHA-256: $digest"
        Write-Host "Verified $($target.Count) tests and $($target.Files) files in $unpacked"
        if ($CheckOnly) {
            return [pscustomobject]@{ scope = $Scope; source = $commit; manifestSha256 = $digest }
        }
        Write-Host 'Open the local address below. Press Ctrl+C to stop.'
        Invoke-MindQuizTool $node $launch
        return
    }
    $receipt = Invoke-MindQuizTool $node @('scripts/package-candidate.mjs', $Scope, $commit, $delivery) | ConvertFrom-Json
} finally {
    Pop-Location
}

$target = $expected[$Scope]
$archive = Join-Path $delivery "mindquiz-$Scope-$($commit.Substring(0, 12)).zip"
if ($receipt.source.commit -cne $commit -or $receipt.source.checkoutDirty -or $receipt.profile -cne $Scope -or
    $receipt.build.lockSha256 -cne $lock -or $receipt.baseFiveManifestSha256 -cne $expected.five.Digest -or
    $receipt.manifestSha256 -cne $target.Digest -or $receipt.testIds.Count -ne $target.Count -or
    $receipt.staticFileCount -ne $target.Files -or $receipt.archive -cne $archive -or
    (Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ine $receipt.zipSha256) {
    throw 'Package does not match the expected source, scope or SHA-256.'
}

Expand-Archive -LiteralPath $archive -DestinationPath $unpacked
$launcher = Join-Path $unpacked 'start.mjs'
$check = Invoke-MindQuizTool $node @($launcher, '--check') | ConvertFrom-Json
if ($check.profile -cne $Scope -or $check.tests -ne $target.Count -or $check.verifiedFiles -ne $target.Files) {
    throw 'Unpacked bundle did not pass launcher verification.'
}
Write-Host "Manifest SHA-256: $($receipt.manifestSha256)"
Write-Host "ZIP SHA-256: $($receipt.zipSha256)"
Write-Host "Verified $($check.tests) tests and $($check.verifiedFiles) files in $unpacked"
if ($CheckOnly) { return $receipt }

Write-Host 'Open the local address below. Press Ctrl+C to stop.'
Invoke-MindQuizTool $node @($launcher)
