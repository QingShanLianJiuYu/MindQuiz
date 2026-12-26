#Requires -Version 7.2
[CmdletBinding()]
param(
    [ValidateSet('five', 'six', 'v32', 'night-shop', 'resume-task', 'rain-radio', 'workbench', 'pair-turn', IgnoreCase = $false)]
    [string]$Scope = 'five',
    [string]$OldNodeDirectory
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$entry = Join-Path $PSScriptRoot '../../scripts/candidate-delivery/Rebuild-MindQuiz.ps1'
$source = '012b97b07158eb99a56d45ab928537862ee97f46'
$profiles = Get-Content (Join-Path $PSScriptRoot '../../docs/evidence/v414/profiles.json') -Raw | ConvertFrom-Json
$editing = $Scope -ceq 'workbench'
$standalone = $Scope -cin 'night-shop', 'resume-task', 'rain-radio'
$packaged = $Scope -cin 'five', 'six', 'v32'
$sourceProfile = if ($editing) { 'v32' } else { $Scope }
$route = if ($editing) { '/content-inspector/' } elseif ($standalone) { '/' } else { '/candidate/' }
$pair = $Scope -ceq 'pair-turn'
if ($pair) {
    $source = 'be2e3ad0f3bf5b5bc866e0a87c3197d854cfc75b'
    $practiceDigest = '0ed2d1ae4bb94f9a8f2371b26e25d2b70ccaee77368d768a55efaa1673453d5d'
    $route = '/candidate/research/pair-turn/'
} else {
    $expected = $profiles.profiles | Where-Object name -CEQ $sourceProfile
    if ($profiles.commit -cne $source -or @($expected).Count -ne 1) { throw 'Pinned source or scope mismatch.' }
    if ($standalone -and ($expected.catalog.Count -ne 1 -or $expected.catalog[0] -cne $Scope)) {
        throw 'An isolated content candidate must have exactly the requested ID.'
    }
}

function Assert-Refused([hashtable]$Options, [string]$Pattern) {
    try {
        if (-not $Options.ContainsKey('Scope')) { $Options.Scope = $Scope }
        $null = & $entry @Options -CheckOnly
    } catch {
        if ("$($_.FullyQualifiedErrorId) $_" -notmatch $Pattern) { throw }
        return
    }
    throw "Expected rejection matching $Pattern."
}

function Read-LocalFile([string]$Uri, [string]$Type) {
    $reply = Invoke-WebRequest -Uri $Uri -NoProxy -TimeoutSec 8 -MaximumRedirection 0
    if ($reply.StatusCode -ne 200 -or ($reply.Headers['Content-Type'] -join '') -notlike "$Type*" -or
        ($reply.Headers['Content-Security-Policy'] -join '') -notmatch "connect-src 'none'" -or
        ($reply.Headers['Cache-Control'] -join '') -notmatch 'no-store' -or
        ($reply.Headers['X-Content-Type-Options'] -join '') -ne 'nosniff') {
        throw "Expected isolated $Type content at $Uri."
    }
    return $reply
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
    } until ($line -match '^https?://')
    if ($line -cnotmatch ('^http://127\.0\.0\.1:\d+' + [regex]::Escape($route) + '$')) {
        throw "Unexpected listener or entry route for $Scope."
    }
    $url = $line
    $origin = ([uri]$url).GetLeftPart([UriPartial]::Authority)
    $zipRows = @($log -cmatch '^ZIP SHA-256:')
    $zipDigest = $null
    if ($packaged) {
        if ($zipRows.Count -ne 1 -or $zipRows[0] -cnotmatch '^ZIP SHA-256: [a-f0-9]{64}$') {
            throw 'Missing or malformed package digest.'
        }
        $zipDigest = $zipRows[0].Split(' ')[-1]
    } elseif ($zipRows.Count) {
        throw 'An editor or isolated D candidate must not produce a ZIP.'
    }
    if ($log[0] -notlike "*/ $Scope / $source") { throw 'Wrong source.' }
    if ($pair) {
        if ($log -cnotcontains "Practice SHA-256: $practiceDigest" -or
            $log -cnotcontains 'Verified 5 first questions and 15 local resources') {
            throw 'Unexpected pair practice resource inventory.'
        }
    } elseif ($log -cnotcontains "Manifest SHA-256: $($expected.manifest_sha256)" -or
        -not ($log -clike "Verified $($expected.catalog.Count) tests and $($expected.file_count) files in *")) {
        throw 'Scope, source or digest mismatch.'
    }
    $catalog = Read-LocalFile $url 'text/html'
    $foreign = Invoke-WebRequest -Uri $url -Headers @{ Host = 'foreign.invalid' } -NoProxy -SkipHttpErrorCheck -TimeoutSec 8
    $post = Invoke-WebRequest -Uri $url -Method Post -NoProxy -SkipHttpErrorCheck -TimeoutSec 8
    if ($foreign.StatusCode -ne 403 -or $post.StatusCode -ne 405) { throw 'Loopback request guards failed.' }
    $blocked = @('receipt.json', 'start.mjs', 'scripts/candidate-delivery/Rebuild-MindQuiz.ps1',
        'internal-manifest.json', 'artifact-manifest.json', 'scripts/content-workbench/admissions.json')
    foreach ($id in 'night-shop', 'resume-task', 'rain-radio') {
        $blocked += @("scripts/content-workbench/examples/$id.json", "content-workbench/examples/$id.json", "candidate/tests/$id/")
    }
    if (-not $packaged) { $blocked += @('candidate/', 'candidate/index.html', 'js/candidate-boot.js') }
    if (-not $editing) {
        $blocked += @('content-inspector/', 'content-inspector/snapshot.js', 'content-workbench/',
            'content-workbench/index.html', 'content-workbench/editor.js')
    }
    if (-not $standalone) {
        $blocked += @('internal/start.js', 'internal/runtime.js')
        if ($catalog.Content -cmatch 'id="snapshot"|night-shop|resume-task|rain-radio') { throw 'Unexpected standalone content.' }
    }

    $contentId = $null
    if ($pair) {
        $blocked += @('', 'index.html', 'js/main.js', 'js/productContent.js', 'js/productStorage.js',
            'candidate/research/study-recall-practice/', 'candidate/research/daily-reset-reflection/')
        $null = Read-LocalFile "$origin/js/productPairTurn.js" 'text/javascript'
        $null = Read-LocalFile "$origin/css/product-pair-turn.css" 'text/css'
        $prompts = Read-LocalFile "$origin/js/pairPrompts.js" 'text/javascript'
        $cards = ($prompts.Content -creplace '^export default ', '' -creplace ';$', '') | ConvertFrom-Json
        if ($cards.Count -ne 5 -or ($cards.id -join ',') -cne ($profiles.profiles[0].catalog -join ',')) {
            throw 'Wrong first prompts.'
        }
        foreach ($card in $cards) {
            if (($card.PSObject.Properties.Name -join ',') -cne 'id,cover,question,options') { throw 'Unexpected prompt data.' }
            $null = Read-LocalFile ($origin + $card.cover) 'image/webp'
        }
    } elseif ($editing) {
        $blocked += @('', 'index.html')
        if ($catalog.Content -cnotmatch 'id="open-workbench" href="/content-workbench/"') {
            throw 'Inspector has no editor link.'
        }
        $registry = Read-LocalFile "$origin/content-inspector/snapshot.js" 'text/javascript'
        foreach ($asset in $profiles.workbench_assets.PSObject.Properties) {
            $mime = if ($asset.Name.EndsWith('.css')) { 'text/css' } else { 'text/javascript' }
            $file = Read-LocalFile "$origin/content-workbench/$($asset.Name)" $mime
            $hash = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($file.RawContentStream.ToArray()))
            if ($hash -ine $asset.Value) { throw "Unexpected served editor asset: $($asset.Name)." }
        }
        $editor = Read-LocalFile "$origin/content-workbench/" 'text/html'
        # The served HTML includes the catalog and reserved IDs. It is not the source template.
        $entryHash = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($editor.RawContentStream.ToArray()))
        if ($entryHash -ine $profiles.workbench_entry_sha256) { throw 'Unexpected embedded workbench catalog.' }
        if ($registry.Content -cnotmatch '"profile":"v32"' -or $registry.Content -cnotmatch $expected.manifest_sha256 -or
            $editor.Content -cnotmatch 'src="/content-workbench/editor.js"' -or
            $editor.Content -cnotmatch $expected.manifest_sha256 -or $editor.Content -cnotmatch 'id="import-file"') {
            throw 'Expected the verified twelve-item source and active editor controls.'
        }
        $null = Read-LocalFile "$origin/content-inspector/inspector.js" 'text/javascript'
    } elseif ($standalone) {
        $data = [regex]::Matches($catalog.Content, '<div hidden id="snapshot">([^<]+)</div>')
        if ($data.Count -ne 1 -or $catalog.Content -cnotmatch 'src="/internal/start.js"') {
            throw 'Expected a standalone product with one inert snapshot.'
        }
        $item = [Net.WebUtility]::HtmlDecode($data[0].Groups[1].Value) | ConvertFrom-Json
        $contentId = $item.id
        if ($contentId -cne $Scope -or $item.storage -cne 'session-only' -or $item.publication -cne 'pending') {
            throw 'Wrong content ID, persistence or publication policy.'
        }
        foreach ($asset in 'start', 'runtime', 'contract') {
            $null = Read-LocalFile "$origin/internal/$asset.js" 'text/javascript'
        }
    } else {
        $null = Read-LocalFile "$origin/js/candidate-boot.js" 'text/javascript'
    }
    if (-not $pair) {
        $blocked += @('candidate/research/pair-turn/', 'js/productPairTurn.js', 'js/pairPrompts.js', 'css/product-pair-turn.css')
    }
    foreach ($file in $blocked) {
        $denied = Invoke-WebRequest -Uri "$origin/$file" -NoProxy -SkipHttpErrorCheck -TimeoutSec 8 -MaximumRedirection 0
        if ($denied.StatusCode -ne 404) { throw "Private file exposed: $file" }
    }
    [ordered]@{
        check = 'owner foreground rebuild'; os = [Environment]::OSVersion.VersionString
        pwsh = $PSVersionTable.PSVersion.ToString(); source = $source; scope = $Scope
        manifestSha256 = if ($pair) { $null } else { $expected.manifest_sha256 }
        practiceSha256 = if ($pair) { $practiceDigest } else { $null }
        files = if ($pair) { 15 } else { $expected.file_count }
        zipSha256 = $zipDigest; route = $route; editor = $editing; contentId = $contentId; isolatedPaths = $blocked.Count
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
