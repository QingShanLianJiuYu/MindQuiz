#Requires -Version 7.2
# Started by offline.py in an isolated process with only local test programs on PATH.
param([string]$Entry, [switch]$Baseline)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
if ($env:MQ_FAKE_ONLY -ne '1' -or -not $env:MQ_FAKE_BIN) { throw 'Use offline.py.' }
# PowerShell can prepend PSHOME on startup. Keep only the stub directory.
$env:PATH = $env:MQ_FAKE_BIN
foreach ($program in 'git','node','npm','tar','zip') {
    $path = (Get-Command -CommandType Application $program | Select-Object -First 1).Source
    if ($path -cne (Join-Path $env:MQ_FAKE_BIN $program)) { throw "Test substitute not resolved for $program" }
}

function Confirm-Outcome($name, $scope, $promptValue, $managerValue, $pattern) {
    $env:MQ_CASE = $name
    if ($name -cne 'empty') {
        $env:GIT_TERMINAL_PROMPT = $promptValue
        $env:GCM_INTERACTIVE = $managerValue
    }
    $where = (Get-Location).Path
    $message = ''
    try { $null = & $Entry -Scope $scope -CheckOnly 6>$null }
    catch { $message = $_.Exception.Message }
    if ($message -notmatch $pattern) { throw "$name produced an unexpected result: $message" }
    if (($env:GIT_TERMINAL_PROMPT -cne $promptValue) -or ($env:GCM_INTERACTIVE -cne $managerValue) -or
        ($env:GIT_ASKPASS -cne 'fake-configured-provider') -or (Get-Location).Path -cne $where) {
        throw "$name changed its caller"
    }
    [pscustomobject]@{ case = $name; scope = $scope; restored = $true; failure = $message } | ConvertTo-Json -Compress
}

if ($Baseline) {
    Confirm-Outcome baseline workbench $null $null 'failed \(exit 91\)'
    return
}
Confirm-Outcome empty workbench '' '' 'Pinned source download failed without prompting.*exit 47'
Confirm-Outcome missing workbench $null $null 'Pinned source download failed without prompting.*exit 47'
Confirm-Outcome configured workbench '1' 'auto' 'Pinned source download failed without prompting.*exit 47'
Confirm-Outcome fetched workbench '1' $null '^Fetched revision differs from the trusted commit\.$'
Confirm-Outcome head pair-turn $null 'always' '^Unexpected source or build lock\.$'
Confirm-Outcome lock workbench '0' 'never' '^Unexpected source or build lock\.$'
