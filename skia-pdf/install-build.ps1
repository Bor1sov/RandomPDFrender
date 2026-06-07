param(
  [Parameter(Mandatory = $true)]
  [string]$BuildDirectory
)

$ErrorActionPreference = 'Stop'

$resolvedBuild = (Resolve-Path -LiteralPath $BuildDirectory).Path
$projectRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$destination = Join-Path $projectRoot 'public\canvaskit-pdf'
$jsSource = Join-Path $resolvedBuild 'canvaskit.js'
$wasmSource = Join-Path $resolvedBuild 'canvaskit.wasm'

if (-not (Test-Path -LiteralPath $jsSource)) {
  throw "canvaskit.js was not found in $resolvedBuild"
}

if (-not (Test-Path -LiteralPath $wasmSource)) {
  throw "canvaskit.wasm was not found in $resolvedBuild"
}

New-Item -ItemType Directory -Force -Path $destination | Out-Null
Copy-Item -LiteralPath $jsSource -Destination (Join-Path $destination 'canvaskit.js') -Force
Copy-Item -LiteralPath $wasmSource -Destination (Join-Path $destination 'canvaskit.wasm') -Force

$manifest = @'
{
  "pdfBackend": true
}
'@

Set-Content -LiteralPath (Join-Path $destination 'manifest.json') -Value $manifest -Encoding utf8
Write-Host "Custom CanvasKit PDF build installed in $destination"
