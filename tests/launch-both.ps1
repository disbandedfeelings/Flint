$ErrorActionPreference = 'Continue'
function Test-App([string]$exe, [string]$label) {
  Get-Process Flint -ErrorAction SilentlyContinue | Stop-Process -Force
  Start-Sleep -Seconds 3
  $p = Start-Process -FilePath $exe -PassThru
  $ok = $false
  for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Seconds 3
    $running = Get-Process Flint -ErrorAction SilentlyContinue
    if ($running -and $running.Count -ge 2) { $ok = $true; break }
  }
  $count = (Get-Process Flint -ErrorAction SilentlyContinue | Measure-Object).Count
  Write-Host ("{0}: started={1} electronProcesses={2}" -f $label, $ok, $count)
  Get-Process Flint -ErrorAction SilentlyContinue | Stop-Process -Force
  Start-Sleep -Seconds 2
  return $ok
}
$installed = Join-Path $env:TEMP 'flint-install-test\Flint.exe'
$portable  = (Resolve-Path 'release\Flint-Portable-1.0.0-x64.exe').Path
$a = Test-App $installed 'NSIS-installed app'
$b = Test-App $portable 'Portable exe'
Write-Host ''
Write-Host ("RESULT installed={0} portable={1}" -f $a, $b)
