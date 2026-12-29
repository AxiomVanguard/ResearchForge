param([string]$Destination, [string[]]$Skills)
$ErrorActionPreference = 'Stop'
if (-not $Destination) {
    $homeDir = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $HOME '.codex' }
    $Destination = Join-Path $homeDir 'skills'
}
$all = @('research-context','research-filter','evidence-trace','research-check','research-review','research-revision','research-literature','research-data','research-analysis','research-reproduce','research-mode','research-design','research-write')
if (-not $Skills) { $Skills = $all }
$source = Join-Path $PSScriptRoot 'skills'
$seen = @{}
foreach ($name in $Skills) {
    if ($all -cnotcontains $name) { throw "Unknown skill: $name" }
    if ($seen.ContainsKey($name)) { throw "Duplicate skill: $name" }
    $seen[$name] = $true
    if (-not (Test-Path -LiteralPath (Join-Path $source "$name/SKILL.md") -PathType Leaf)) { throw "Missing source: $name" }
    if ($name -eq 'research-check') {
        foreach ($helper in @('compare','audit','scope','records')) {
            if (-not (Test-Path -LiteralPath (Join-Path $source "$name/scripts/$helper.js") -PathType Leaf)) {
                throw "Missing research-check helper: $helper"
            }
        }
    }
    if ($name -eq "research-check" -and -not (Test-Path -LiteralPath (Join-Path $source "$name/scripts/extract.py") -PathType Leaf)) { throw "Missing optional extractor" }
    if ($name -eq "research-revision" -and -not (Test-Path -LiteralPath (Join-Path $source "$name/scripts/doc-snapshot.py") -PathType Leaf)) { throw "Missing optional document snapshot" }
    if ($name -eq "research-mode") { foreach ($helper in @("doctor.js","doctor-scope.js")) { if (-not (Test-Path -LiteralPath (Join-Path $source "$name/scripts/$helper") -PathType Leaf)) { throw "Missing Doctor helper: $helper" } } }
    $target = Join-Path $Destination $name
    if (Test-Path -LiteralPath $target) { throw "Refusing to overwrite existing skill: $name" }
    # A broken symbolic link may be excluded by Test-Path.
    if (Get-Item -LiteralPath $target -Force -ErrorAction SilentlyContinue) { throw "Refusing existing target: $name" }
}
New-Item -ItemType Directory -Force -Path $Destination | Out-Null
foreach ($name in $Skills) {
    Copy-Item -LiteralPath (Join-Path $source $name) -Destination (Join-Path $Destination $name) -Recurse
    Write-Output "Installed $name"
}
