# Upstream watch
#
#   .\tools\upstream.ps1            # report only, exit 2 when something moved
#   .\tools\upstream.ps1 -Record    # accept the current state as the new baseline
#   .\tools\upstream.ps1 -Json      # machine output, for the scheduled job
#
# DarkCode Infinite is built on top of OpenCode Infinite, which publishes its source and releases
# on GitLab. The engine this app carries is compiled from that tree, so a commit there can change
# how the route, the tunnel or the free lane behaves. This script answers one question and nothing
# else: has the upstream tree moved since the baseline recorded in docs/upstream.json?
#
# It talks to the public GitLab API only. No token, no clone, no download: the tree archive is
# 146 MB and only needed when there is something to read.

param(
    [switch]$Record,
    [switch]$Json,
    [string]$Project = '88367491',
    [string]$Ref = 'main'
)

$ErrorActionPreference = 'Stop'

$repo = Split-Path -Parent $PSScriptRoot
$stateFile = Join-Path $repo 'docs\upstream.json'
$api = "https://gitlab.com/api/v4/projects/$Project"

function Get-Json([string]$url) {
    $raw = & 'C:\Windows\System32\curl.exe' -sL --max-time 45 -H 'Accept: application/json' $url
    if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($raw)) {
        throw "sin respuesta de $url"
    }
    return $raw | ConvertFrom-Json
}

$commit = Get-Json "$api/repository/commits/$Ref"
$releases = Get-Json "$api/releases?per_page=1"
$latest = if ($releases.Count -gt 0) { $releases[0] } else { $null }

$now = @{
    project    = $Project
    projectUrl = 'https://gitlab.com/jekooo/opencode-infinite'
    ref        = $Ref
    commit     = $commit.id
    committed  = $commit.committed_date
    subject    = $commit.title
    release    = if ($latest) { $latest.tag_name } else { '' }
    released   = if ($latest) { $latest.released_at } else { '' }
    checkedAt  = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
}

$prev = $null
if (Test-Path $stateFile) {
    $prev = Get-Content $stateFile -Raw | ConvertFrom-Json
}

$moved = $prev -and ($prev.commit -ne $now.commit -or $prev.release -ne $now.release)

if ($Record -or -not $prev) {
    $now | ConvertTo-Json -Depth 4 | Set-Content -Path $stateFile -Encoding UTF8
    if ($Json) { $now | ConvertTo-Json -Depth 4 } else {
        "baseline recorded"
        "  commit  {0}  {1}" -f $now.commit.Substring(0, 10), $now.subject
        "  release {0}" -f $now.release
    }
    exit 0
}

if ($Json) {
    @{
        moved    = [bool]$moved
        baseline = $prev
        upstream = $now
    } | ConvertTo-Json -Depth 5
} else {
    "upstream  {0}  {1}" -f $now.commit.Substring(0, 10), $now.subject
    "release   {0}   ({1})" -f $now.release, $now.released
    "baseline  {0}  {1}" -f $prev.commit.Substring(0, 10), $prev.release
    if ($moved) {
        ""
        "MOVED since $($prev.checkedAt)"
        "  commit  $($prev.commit) -> $($now.commit)"
        if ($prev.release -ne $now.release) {
            "  release $($prev.release) -> $($now.release)"
        }
        ""
        "Next: read the diff, check engine/warp.rs, engine/mod.rs and warp_direct.rs,"
        "then rebuild with .\build.ps1 -Version <next> -Code <next> and -Record."
    } else {
        "sin cambios"
    }
}

if ($moved) { exit 2 } else { exit 0 }
