# DarkCode Infinite smoke test
#
#   .\tools\smoke.ps1 -Apk E:\jhon\build\oci-engine\out\DarkCode-Infinite-v3.8.66.apk
#
# Installs the APK over the current build (-r -d, data kept), clears logcat, launches the app,
# waits until the WARP route answers, presses New IP three times and fails when the engine logged
# "warp start failed" anywhere in the run. Coordinates default to the bench phone; pass
# -ToggleX/-ToggleY/-NewX/-NewY for another screen. Exit code 0 = pass, 1 = fail.
param(
    [string]$Apk = '',
    [string]$Serial = '',
    [int]$ToggleX = 622,
    [int]$ToggleY = 1496,
    [int]$NewX = 126,
    [int]$NewY = 1459,
    [int]$Rotations = 3,
    [int]$ReadyTimeoutSec = 240,
    [int]$RotateTimeoutSec = 70,
    [string]$Package = 'com.morgan.infinite'
)

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($Apk)) {
    $Apk = Join-Path $repo 'docs\dl\DarkCode-Infinite.apk'
}
if (-not (Test-Path -LiteralPath $Apk)) { throw "APK not found: $Apk" }
if (-not [System.IO.Path]::IsPathRooted($Apk)) { $Apk = (Resolve-Path -LiteralPath $Apk).Path }

$adb = (Get-Command adb -ErrorAction SilentlyContinue).Source
if (-not $adb) { throw 'adb not found on PATH' }

function Invoke-Adb {
    param([string[]]$Cmd)
    if ($Serial) {
        $raw = & $adb -s $Serial @Cmd 2>&1
    } else {
        $raw = & $adb @Cmd 2>&1
    }
    return @{ Code = $LASTEXITCODE; Out = ($raw -join "`n") }
}

function Get-Log([string[]]$Extra = @()) {
    $r = Invoke-Adb (@('logcat', '-d', '-v', 'time') + $Extra)
    return $r.Out
}

$started = Get-Date
$state = Invoke-Adb @('get-state')
if ($state.Code -ne 0 -or $state.Out.Trim() -ne 'device') {
    Write-Host "FAIL device not ready: $($state.Out.Trim())"
    exit 1
}

Write-Host "Installing $([System.IO.Path]::GetFileName($Apk)) ..."
$inst = Invoke-Adb @('install', '-r', '-d', $Apk)
if ($inst.Code -ne 0 -or $inst.Out -notmatch 'Success') {
    Write-Host "FAIL install: $($inst.Out.Trim())"
    exit 1
}

# Clear first, then launch, so every line counted below belongs to this run.
Invoke-Adb @('logcat', '-c') | Out-Null
$launch = Invoke-Adb @('shell', 'am', 'start', '-n', "$Package/.MainActivity")
if ($launch.Code -ne 0 -or $launch.Out -match 'Error') {
    Write-Host "FAIL launch: $($launch.Out.Trim())"
    exit 1
}

Write-Host 'Waiting for the WARP route ...'
$routeRegex = 'warp up:|via 18120 in \d+ ms'
$routeReady = $false
$deadline = (Get-Date).AddSeconds($ReadyTimeoutSec)
while ((Get-Date) -lt $deadline) {
    $log = Get-Log
    if ($log -match $routeRegex) { $routeReady = $true; break }
    Start-Sleep -Seconds 3
}
if (-not $routeReady) {
    Write-Host "FAIL route did not answer within ${ReadyTimeoutSec}s"
    $tail = (Get-Log) -split "`n" | Select-Object -Last 25
    $tail | ForEach-Object { Write-Host "  $_" }
    exit 1
}
$readySec = [Math]::Round(((Get-Date) - $started).TotalSeconds, 1)
Write-Host "Route ready in ${readySec}s"

$okRotations = 0
for ($i = 1; $i -le $Rotations; $i++) {
    $before = ([regex]::Matches((Get-Log), 'ocrotate.*timing restore=')).Count
    Invoke-Adb @('shell', 'input', 'tap', "$ToggleX", "$ToggleY") | Out-Null
    Start-Sleep -Milliseconds 600
    Invoke-Adb @('shell', 'input', 'tap', "$NewX", "$NewY") | Out-Null
    Write-Host "New IP $i tapped, waiting for the timing line ..."

    $seen = $false
    $rotDeadline = (Get-Date).AddSeconds($RotateTimeoutSec)
    while ((Get-Date) -lt $rotDeadline) {
        Start-Sleep -Seconds 2
        $now = ([regex]::Matches((Get-Log), 'ocrotate.*timing restore=')).Count
        if ($now -gt $before) { $seen = $true; break }
    }
    if ($seen) {
        $okRotations++
        Write-Host "  rotation $i completed"
    } else {
        Write-Host "  rotation $i did not log a timing line"
    }
    Start-Sleep -Seconds 2
}

$log = Get-Log
$failed = ([regex]::Matches($log, 'warp start failed', 'IgnoreCase')).Count
$timings = [regex]::Matches($log, 'ocrotate[^\r\n]*timing [^\r\n]*') |
        ForEach-Object { $_.Value.Trim() }
$missLines = ([regex]::Matches($log, 'ocautorotate[^\r\n]*miss \d+/3')).Count

Write-Host ''
Write-Host '--- smoke summary ---'
Write-Host "apk            : $([System.IO.Path]::GetFileName($Apk))"
Write-Host "route ready    : ${readySec}s"
Write-Host "rotations      : $okRotations / $Rotations"
Write-Host "warp start failed : $failed"
Write-Host "miss lines     : $missLines"
if ($timings.Count -gt 0) {
    Write-Host 'rotation timing:'
    $timings | ForEach-Object { Write-Host "  $_" }
}

if ($failed -eq 0 -and $okRotations -eq $Rotations) {
    Write-Host 'PASS'
    exit 0
}
Write-Host 'FAIL'
exit 1
