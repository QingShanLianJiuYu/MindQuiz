#Requires -Version 7.2
<#
.SYNOPSIS
    Rebuild a pinned local candidate in a fresh directory and start the local launcher.
.EXAMPLE
    ./Rebuild-MindQuiz.ps1 -Scope five
.EXAMPLE
    ./Rebuild-MindQuiz.ps1 -Scope night-shop
.EXAMPLE
    ./Rebuild-MindQuiz.ps1 -Scope pair-turn
.EXAMPLE
    ./Rebuild-MindQuiz.ps1 -Scope workbench
.EXAMPLE
    ./Rebuild-MindQuiz.ps1 -Scope v32 -CheckOnly
#>
[CmdletBinding()]
param(
    [ValidateSet('five', 'six', 'v32', 'night-shop', 'resume-task', 'rain-radio', 'workbench', 'pair-turn', IgnoreCase = $false)]
    [string]$Scope = 'five',
    [switch]$CheckOnly
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# Pin both the source and the static bytes. Never follow a moving branch.
$commit = 'dddcbfd018f43495114c6dfc8f2f1e2996254403'
$pair = $Scope -ceq 'pair-turn'
if ($pair) { $commit = 'be2e3ad0f3bf5b5bc866e0a87c3197d854cfc75b' }
$repository = 'https://github.com/QingShanLianJiuYu/MindQuiz.git'
$lock = '90098fb7c2ed373834372de3ebf1e8702dbf5ffe9c5d2cff8be57df92a6d7258'
$expected = @{
    five = @{ Count = 5;  Files = 46; Digest = '2f621d274f35bc1eed9584ffae79eb84284f446bd393368c0ca68e3ed2dffece' }
    six  = @{ Count = 6;  Files = 52; Digest = '5b33d05cfd6f1ef86021c02cdb4a218ac08491c51afb8bdec3f9831bd58b8da1' }
    v32  = @{ Count = 12; Files = 92; Digest = '6654263a16efd64f302e12e8200e71239e8530ea3c1480b3b8db2b04399959b3' }
    'resume-task' = @{ Count = 1; Files = 20; Digest = '9f7583de64288778f23e5b58e7cda20a14a25630d23363502077fdbe321d18d1' }
    'night-shop' = @{ Count = 1; Files = 22; Digest = '065e4c08da35553f886066ac3532dfcf961af9e8dae2f37b18bc478d5f5222f4' }
    'rain-radio' = @{ Count = 1; Files = 20; Digest = 'cf491b7de0b548b1293ecf66fc1afdfd27a7ca3ce38bd17dfca45b8a81cee778' }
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
if (-not $pair) {
    $null = Resolve-MindQuizTool tar
    if ($IsWindows) {
        $npm = Join-Path (Split-Path $node -Parent) 'node_modules/npm/bin/npm-cli.js'
        if (-not (Test-Path -LiteralPath $npm -PathType Leaf)) { throw 'Node.js with bundled npm is required.' }
    } else {
        $null = Resolve-MindQuizTool zip
        $npm = Resolve-MindQuizTool npm
    }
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
    # Apply non-interactive settings to the fetch child only. The calling
    # terminal and its configured helpers must keep their original environment.
    $fetch = [Diagnostics.ProcessStartInfo]::new($git)
    $fetch.WorkingDirectory = $source
    $fetch.UseShellExecute = $false
    $fetch.Environment['GIT_TERMINAL_PROMPT'] = '0'
    $fetch.Environment['GCM_INTERACTIVE'] = 'never'
    foreach ($argument in ($options + @('fetch', '--quiet', '--no-tags', '--depth=1', $repository, $commit))) {
        $fetch.ArgumentList.Add($argument)
    }
    $download = [Diagnostics.Process]::Start($fetch)
    try {
        $download.WaitForExit()
        if ($download.ExitCode -ne 0) {
            throw "Pinned source download failed without prompting (exit $($download.ExitCode)). Check GitHub access and network connectivity, then retry."
        }
    } finally {
        $download.Dispose()
    }
    if ((Invoke-MindQuizTool $git ($options + @('rev-parse', '--verify', 'FETCH_HEAD^{commit}'))) -cne $commit) {
        throw 'Fetched revision differs from the trusted commit.'
    }
    Invoke-MindQuizTool $git ($options + @('checkout', '--quiet', '--detach', $commit))
    if ((Invoke-MindQuizTool $git ($options + @('rev-parse', '--verify', 'HEAD^{commit}'))) -cne $commit -or
        (Get-FileHash -LiteralPath 'scripts/candidate-build/package-lock.json' -Algorithm SHA256).Hash -ine $lock) {
        throw 'Unexpected source or build lock.'
    }
    # The standalone exercise uses only Node built-ins. Verify its rendered routes
    # in a temporary loopback session without installing or packaging anything.
    if ($pair) {
        $digest = Invoke-MindQuizTool $node @('--input-type=module', '-e', @'
import { createHash } from 'node:crypto';
import { startContentPractice } from './scripts/serve-content-practice.mjs';
const site = await startContentPractice({ profile: 'pair-turn' });
try {
  const inventory = [];
  async function inspect(path) {
    const reply = await fetch(site.origin + path, { redirect: 'error' });
    if (reply.status !== 200) throw Error('Missing practice resource');
    const bytes = Buffer.from(await reply.arrayBuffer());
    inventory.push([path, bytes.length, createHash('sha256').update(bytes).digest('hex')]);
    return bytes;
  }
  const prompts = await inspect('/js/pairPrompts.js');
  const cards = JSON.parse(prompts.toString().slice('export default '.length, -1));
  const paths = [new URL(site.url).pathname, '/assets/p02-r03/brand-favicon.svg',
    '/js/content-practice-entry.js', '/js/productPairTurn.js', '/js/productBrand.js',
    '/css/style.css', '/css/product-candidate.css', '/css/product-brand.css', '/css/product-pair-turn.css',
    ...cards.map(card => card.cover)];
  if (cards.length !== 5 || new Set(paths).size !== 14) throw Error('Unexpected practice scope');
  for (const path of paths) await inspect(path);
  console.log(createHash('sha256').update(JSON.stringify(inventory)).digest('hex'));
} finally {
  await site.close();
}
'@)
        if ($digest -cne '0ed2d1ae4bb94f9a8f2371b26e25d2b70ccaee77368d768a55efaa1673453d5d') {
            throw 'Unexpected pair-turn resources.'
        }
        Write-Host "Practice SHA-256: $digest"
        Write-Host 'Verified 5 first questions and 15 local resources'
        if ($CheckOnly) {
            return [pscustomobject]@{ scope = $Scope; source = $commit; practiceSha256 = $digest }
        }
        Write-Host 'Open the local address below. Press Ctrl+C to stop.'
        Invoke-MindQuizTool $node @('scripts/serve-content-practice.mjs', 'pair-turn')
        return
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
    if ($Scope -in 'workbench', 'night-shop', 'resume-task', 'rain-radio') {
        if ($Scope -eq 'workbench') {
            # Editor assets are served separately from the v32 catalog.
            $editorAssets = @{
                'index.html' = '8c226aca3255991c55e0c7bbdd2352367d0882c7cd1a261e03c9409444621d6a'
                'editor.css' = 'b0e33013f51f04282190e4e2bc3c58bf837ecd24dd499a09945dcb993c4997b1'
                'editor.js' = '947047a9173a04b1d1fe4ac3c6a319e7a845ac710588fe3b8e6105dd99d4da40'
                'contract.js' = '10105d5bdf7e85debe8d324bead07e45dce20f1dca6e4db5be12acdd6c678068'
                'runtime.js' = 'e8c4d4b24805d8c777a43de77497ef171c79d0d7ada36e7443ff1c69c70ca8dd'
                'runtime.css' = '22f7f029ccb905213531fe905429b4f882661c1b9145d7f7039d3e5645e0f617'
            }
            foreach ($asset in $editorAssets.Keys) {
                if ((Get-FileHash -LiteralPath "scripts/content-workbench/$asset" -Algorithm SHA256).Hash -ine $editorAssets[$asset]) {
                    throw "Unexpected workbench asset: $asset."
                }
            }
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
