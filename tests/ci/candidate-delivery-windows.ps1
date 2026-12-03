[CmdletBinding()]
param(
    [string]$Archive,
    [string]$Sha256,
    [string]$Commit,
    [string]$OldNodeDirectory,
    [int]$InterruptConsole
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
if (-not $IsWindows) { throw 'Use an actual Windows host and PowerShell 7.' }

# Each launcher has its own console so the test can signal it without signaling the runner.
Add-Type -TypeDefinition @'
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;
using System.Text;

public static class MindQuizWindowsConsole {
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct StartupInfo {
        public uint Size;
        public string Reserved, Desktop, Title;
        public uint X, Y, XSize, YSize, XCount, YCount, Fill, Flags;
        public ushort ShowWindow, ReservedBytes;
        public IntPtr ReservedPointer, StandardInput, StandardOutput, StandardError;
    }
    [StructLayout(LayoutKind.Sequential)]
    private struct ProcessInfo {
        public IntPtr Process, Thread;
        public int ProcessId, ThreadId;
    }
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, ExactSpelling = true, SetLastError = true)]
    private static extern bool CreateProcessW(string app, StringBuilder command, IntPtr processAttributes,
        IntPtr threadAttributes, bool inherit, uint flags, IntPtr environment, string directory,
        ref StartupInfo startup, out ProcessInfo info);
    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool CloseHandle(IntPtr handle);
    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool FreeConsole();
    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool AttachConsole(int processId);
    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool SetConsoleCtrlHandler(IntPtr handler, bool add);
    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool GenerateConsoleCtrlEvent(uint type, uint processGroup);

    public static int Start(string command, string folder, string script) {
        var startup = new StartupInfo { Size = (uint)Marshal.SizeOf(typeof(StartupInfo)) };
        var line = new StringBuilder("\"" + command + "\" /d /c " + script);
        ProcessInfo info;
        const uint newConsole = 0x00000010;
        if (!CreateProcessW(command, line, IntPtr.Zero, IntPtr.Zero, false, newConsole,
            IntPtr.Zero, folder, ref startup, out info)) throw new Win32Exception();
        CloseHandle(info.Thread);
        CloseHandle(info.Process);
        return info.ProcessId;
    }

    public static void Interrupt(int processId) {
        FreeConsole();
        if (!AttachConsole(processId)) throw new Win32Exception();
        try {
            if (!SetConsoleCtrlHandler(IntPtr.Zero, true)) throw new Win32Exception();
            const uint ctrlC = 0;
            if (!GenerateConsoleCtrlEvent(ctrlC, 0)) throw new Win32Exception();
            System.Threading.Thread.Sleep(250);
        } finally {
            FreeConsole();
        }
    }
}
'@

if ($InterruptConsole) {
    [MindQuizWindowsConsole]::Interrupt($InterruptConsole)
    exit 0
}

function Assert-Check([bool]$Condition, [string]$Message) {
    if (-not $Condition) { throw $Message }
}

function Evidence([string]$Check, [hashtable]$Details) {
    [ordered]@{ check = $Check; result = 'pass'; details = $Details } | ConvertTo-Json -Compress -Depth 5
}

function Run-Batch([string]$Folder, [string]$EnvironmentPath, [string]$Expected) {
    $oldPath = $env:Path
    Push-Location -LiteralPath $Folder
    try {
        $env:Path = $EnvironmentPath
        $output = (& $cmd /d /c 'call Open-MindQuiz.cmd < NUL 2>&1' | Out-String).Trim()
        $code = $LASTEXITCODE
        Assert-Check ($code -eq 1) "Expected launcher exit 1, received $code."
        Assert-Check ($output -match $Expected) "Expected a launcher message matching $Expected."
        Assert-Check ($output -notmatch '(?m)^http://127\.0\.0\.1:') 'Rejected launcher started a service.'
        return $code
    } finally {
        $env:Path = $oldPath
        Pop-Location
    }
}

function Connect-Loopback([int]$Port) {
    $client = [System.Net.Sockets.TcpClient]::new()
    try {
        $client.Connect('127.0.0.1', $Port)
        return $true
    } catch [System.Net.Sockets.SocketException] {
        return $false
    } finally {
        $client.Dispose()
    }
}

function Start-Package([string]$Label) {
    $log = Join-Path $scratch "$Label.log"
    $command = 'call "' + (Join-Path $unpacked 'Open-MindQuiz.cmd') + '" > "' + $log + '" 2>&1'
    $launcherId = [MindQuizWindowsConsole]::Start($cmd, $scratch, $command)
    $started.Add((Get-Process -Id $launcherId))
    for ($attempt = 0; $attempt -lt 100; $attempt++) {
        if (Test-Path -LiteralPath $log) {
            $content = Get-Content -LiteralPath $log -Raw
            if ($content -match '(?m)^http://127\.0\.0\.1:(\d+)/candidate/\r?$') {
                $port = [int]$Matches[1]
                $origin = "http://127.0.0.1:$port"
                $answer = Invoke-WebRequest -Uri ($origin + '/candidate/') -NoProxy -TimeoutSec 5
                Assert-Check ($answer.StatusCode -eq 200) 'Loopback catalog did not return 200.'
                $listeners = @(Get-NetTCPConnection -State Listen -LocalPort $port)
                Assert-Check ($listeners.Count -eq 1 -and $listeners[0].LocalAddress -eq '127.0.0.1') 'Actual listener is not loopback-only.'
                return [pscustomobject]@{ Id = $launcherId; Port = $port; Origin = $origin }
            }
        }
        if (-not (Get-Process -Id $launcherId -ErrorAction SilentlyContinue)) { throw 'Launcher exited before starting.' }
        Start-Sleep -Milliseconds 100
    }
    throw 'Launcher did not print its local address.'
}

function Stop-Package($Site) {
    $powershell = Join-Path $PSHOME 'pwsh.exe'
    & $powershell -NoLogo -NoProfile -NonInteractive -File $PSCommandPath -InterruptConsole $Site.Id
    Assert-Check ($LASTEXITCODE -eq 0) 'Could not deliver Ctrl+C to the isolated launcher console.'
    for ($attempt = 0; $attempt -lt 50; $attempt++) {
        if (-not (Connect-Loopback $Site.Port)) {
            return
        }
        Start-Sleep -Milliseconds 100
    }
    throw 'Loopback listener still accepts connections after Ctrl+C.'
}

Assert-Check (Test-Path -LiteralPath $Archive -PathType Leaf) 'An actual ZIP is required.'
Assert-Check ($Sha256 -match '^[0-9a-f]{64}$' -and $Commit -match '^[0-9a-f]{40}$') 'An exact ZIP digest and source SHA are required.'
Assert-Check ((Get-FileHash -LiteralPath $Archive -Algorithm SHA256).Hash -ieq $Sha256) 'ZIP SHA-256 differs.'
$cmd = Join-Path $env:SystemRoot 'System32\cmd.exe'
$systemPath = Join-Path $env:SystemRoot 'System32'
$current = (Get-Command node.exe -CommandType Application | Select-Object -First 1).Source
$currentVersion = & $current --version
$old = Join-Path $OldNodeDirectory 'node.exe'
$oldVersion = & $old --version
Assert-Check ($currentVersion -match '^v(2[2-9]|[3-9]\d)\.' -and $oldVersion -match '^v20\.') 'Actual Node 22+ and Node 20 fixtures are required.'
Assert-Check (-not (Test-Path -LiteralPath (Join-Path $systemPath 'node.exe'))) 'Node was found in the isolated missing-runtime fixture.'
$scratch = Join-Path ([IO.Path]::GetTempPath()) ('mindquiz-win-' + [guid]::NewGuid())
$null = New-Item -ItemType Directory -Path $scratch
$unpacked = Join-Path $scratch '心测 解压 路径'
$started = [System.Collections.Generic.List[System.Diagnostics.Process]]::new()
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
try {
    Expand-Archive -LiteralPath $Archive -DestinationPath $unpacked
    $preview = Get-Content -LiteralPath (Join-Path $unpacked 'receipt.json') -Raw -Encoding utf8 | ConvertFrom-Json
    Assert-Check ($preview.source.commit -ceq $Commit -and $preview.profile -ceq 'v32') 'Packaged source or profile differs.'
    $inspected = & $current (Join-Path $unpacked 'start.mjs') --check | ConvertFrom-Json
    Assert-Check ($LASTEXITCODE -eq 0 -and $inspected.profile -ceq 'v32' -and
        $inspected.tests -eq $preview.testIds.Count -and $inspected.verifiedFiles -eq $preview.staticFileCount) 'Extracted files do not match the receipt.'
    Evidence 'real Windows extraction and bundled integrity check' @{
        os = [Environment]::OSVersion.VersionString; node = $currentVersion; exactSource = $Commit
        zipBytes = (Get-Item -LiteralPath $Archive).Length; zipSha256 = $Sha256
        staticFiles = $inspected.verifiedFiles; tests = $inspected.tests; chineseAndSpaces = $true
        manifestSha256 = $preview.manifestSha256
    }

    $missing = Run-Batch $unpacked $systemPath 'Node\.js 22 is required'
    $outdated = Run-Batch $unpacked "$OldNodeDirectory;$systemPath" 'Node\.js 22 or later is required'
    $separated = Join-Path $scratch '启动器未解压'
    $null = New-Item -ItemType Directory -Path $separated
    Copy-Item -LiteralPath (Join-Path $unpacked 'Open-MindQuiz.cmd') -Destination $separated
    $missingPackage = Run-Batch $separated $env:Path 'Extract the entire ZIP'
    Evidence 'launcher prerequisites' @{ missingNodeExit = $missing; olderNodeExit = $outdated
        oldNode = $oldVersion; missingPackageExit = $missingPackage }

    $manifestPath = Join-Path (Join-Path $unpacked 'artifact') $preview.manifestFile
    $manifest = Get-Content -LiteralPath $manifestPath -Raw -Encoding utf8 | ConvertFrom-Json
    $assetPath = Join-Path (Join-Path $unpacked 'artifact') $manifest.files[0].path
    foreach ($damaged in @($manifestPath, $assetPath)) {
        $bytes = [IO.File]::ReadAllBytes($damaged)
        try {
            [IO.File]::AppendAllText($damaged, 'MindQuiz controlled integrity test')
            $expected = if ($damaged -eq $manifestPath) { '制品清单摘要' } else { '制品文件校验失败' }
            $null = Run-Batch $unpacked $env:Path $expected
        } finally {
            [IO.File]::WriteAllBytes($damaged, $bytes)
        }
    }
    Evidence 'integrity rejection and recovery' @{ damagedManifestExit = 1; damagedAssetExit = 1; restoredBytes = $true }

    $first = Start-Package 'first'
    $second = Start-Package 'second'
    Assert-Check ($first.Port -ne $second.Port) 'A running package prevented selecting a free local port.'
    Assert-Check (Connect-Loopback $first.Port) 'First listener stopped when starting the second.'
    Evidence 'two real cmd launchers select distinct free loopback ports' @{
        listenerCount = 2; bind = '127.0.0.1'; differentWorkingDirectory = $true; portsDiffer = $true
    }

    Stop-Package $second
    Assert-Check (Connect-Loopback $first.Port) 'Ctrl+C in the second console affected the first.'
    $restart = Start-Package 'restarted'
    Assert-Check ($restart.Port -ne $first.Port) 'Restart did not use an available port.'
    Stop-Package $restart
    Stop-Package $first
    Evidence 'foreground Ctrl+C and occupied-port recovery' @{ listenersStopped = 3; remainingListeners = 0 }
} finally {
    foreach ($process in $started) {
        if (-not $process.HasExited) {
            & (Join-Path $systemPath 'taskkill.exe') /PID $process.Id /T /F *> $null
        }
        $process.Dispose()
    }
    Remove-Item -LiteralPath $scratch -Recurse -Force -ErrorAction SilentlyContinue
}
