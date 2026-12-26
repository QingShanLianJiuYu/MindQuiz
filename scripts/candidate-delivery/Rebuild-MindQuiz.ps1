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
$commit = 'e5d580d3c296a6d2968cac67678e548d2b79450e'
$pair = $Scope -ceq 'pair-turn'
if ($pair) { $commit = 'be2e3ad0f3bf5b5bc866e0a87c3197d854cfc75b' }
$repository = 'https://github.com/QingShanLianJiuYu/MindQuiz.git'
$lock = '90098fb7c2ed373834372de3ebf1e8702dbf5ffe9c5d2cff8be57df92a6d7258'
$expected = @{
    five = @{ Count = 5;  Files = 46; Digest = '678b16a8c05f96d9f0ab2146e4115a8cf661d52c37a043d685e9da061f06d035' }
    six  = @{ Count = 6;  Files = 52; Digest = '3028314caf9080d6ed80c6cad8043656342042ef174a92e581a19763f510915d' }
    v32  = @{ Count = 12; Files = 92; Digest = 'f0c236230807bde9f4bfdc8c42c903707397596ab095e2898d2da159b91b8ce2' }
    'resume-task' = @{ Count = 1; Files = 20; Digest = 'b989fc7d6606a973cfa01cc9347125f4d44486d6f435520919f7e7b92b000b79' }
    'night-shop' = @{ Count = 1; Files = 22; Digest = '907a2ba8c5eaf6be30a1a0ecebf039cc262a65af2ccabe6d69856fe5313e414a' }
    'rain-radio' = @{ Count = 1; Files = 20; Digest = '4a662c19759b55764ff858d19357b2cd5081acf120483ca3c2e9afe296c46c6b' }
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
    Invoke-MindQuizTool $git ($options + @('fetch', '--quiet', '--no-tags', '--depth=1', $repository, $commit))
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
                'index.html' = '6609d6a14126ee06fce2accd2536837d289a70ca83867d79df7501112a1971fc'
                'editor.css' = '38c4e8770c69c5cc7ed047913f854bf4d93730277c455230459240b11118061a'
                'editor.js' = 'b8fd2697f88f38e61670febd286ed06a4e881c80a0c610d630d024e488036ce5'
                'contract.js' = '95f621380d27738aa174201420bad6d645048a3c980914c1cf6d947dc076d7e1'
                'runtime.js' = '4e2c246320a2d9397e5948a26d97ad0c2a4430f7caf5b5429db977deceaa5dd0'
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
