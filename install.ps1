param([string]$Destination)
$ErrorActionPreference = 'Stop'
if (-not $Destination) {
    $homeDir = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $HOME '.codex' }
    $Destination = Join-Path $homeDir 'skills'
}
$names = @('research-context','research-filter','evidence-trace','research-check','research-review','research-revision')
$source = Join-Path $PSScriptRoot 'skills'
foreach ($name in $names) {
    if (-not (Test-Path -LiteralPath (Join-Path $source "$name/SKILL.md") -PathType Leaf)) { throw "Missing source: $name" }
    if (Test-Path -LiteralPath (Join-Path $Destination $name)) { throw "Refusing to overwrite existing skill: $name" }
}
New-Item -ItemType Directory -Force -Path $Destination | Out-Null
foreach ($name in $names) {
    Copy-Item -LiteralPath (Join-Path $source $name) -Destination (Join-Path $Destination $name) -Recurse
    Write-Output "Installed $name"
}
