$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

# Smoke test: verifies the main-process surface without GUI interaction.
# 1) the compiled entry point must exist
if (-not (Test-Path 'dist/main/index.js')) { throw 'dist/main/index.js missing - run npm run build first' }
if (-not (Test-Path 'dist/preload/index.js')) { throw 'dist/preload/index.js missing - run npm run build first' }
if (-not (Test-Path 'dist/renderer/index.html')) { throw 'dist/renderer/index.html missing - run npm run build first' }
if (-not (Test-Path 'dist/renderer/integration.js')) { throw 'dist/renderer/integration.js missing - run npm run build first' }

# 2) renderer must load integration.js exactly once and carry the CSP
$html = Get-Content 'dist/renderer/index.html' -Raw
if (($html -split 'integration\.js').Count -ne 2) { throw 'integration.js must be referenced exactly once' }
if ($html -match 'desktop\.js') { throw 'stale desktop.js reference present' }
if ($html -notmatch 'Content-Security-Policy') { throw 'CSP meta tag missing' }
if ($html -match "localStorage\.removeItem\(GKEY\)") { throw 'stale legacy Groq localStorage migration present' }
if ($html -match "Open Spotify and play my favorite playlist\.'") { throw 'seeded demo conversation still present' }
if ($html -match 'fonts\.googleapis\.com') { throw 'remote font load still present' }

# 3) main process must not expose ipcRenderer or nodeIntegration
$main = Get-Content 'dist/main/index.js' -Raw
foreach ($bad in @('nodeIntegration: true', 'sandbox: false', 'contextIsolation: false')) {
  if ($main -match [regex]::Escape($bad)) { throw "insecure BrowserWindow option detected: $bad" }
}

# 4) preload must expose only the flint API
$preload = Get-Content 'dist/preload/index.js' -Raw
if ($preload -match 'ipcRenderer\s*:\s*') { throw 'preload exports raw ipcRenderer' }
if ($preload -notmatch 'flint') { throw 'preload does not expose flint API' }

# 5) audit log path must not be inside app resources
$security = Get-Content 'dist/main/security.js' -Raw
if ($security -notmatch '\.flint') { throw 'audit log path not configured' }

Write-Host 'smoke-main: OK'
