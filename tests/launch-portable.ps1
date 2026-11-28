$ErrorActionPreference = 'Continue'
Get-Process Flint -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 2
$env:ELECTRON_ENABLE_LOGGING = '1'
$p = Start-Process -FilePath 'release\Flint-Portable-1.0.0-x64.exe' -PassThru
$started = $false
for ($i = 0; $i -lt 25; $i++) {
  Start-Sleep -Seconds 3
  $k = Get-Process Flint -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($k) { $started = $true; Write-Host ("portable app started after {0}s (pid {1})" -f (($i+1)*3), $k.Id); break }
}
Write-Host ('portable app started: ' + $started)
Write-Host ('audit dir exists: ' + (Test-Path (Join-Path $env:USERPROFILE '.flint')))
Get-Process Flint -ErrorAction SilentlyContinue | Stop-Process -Force
