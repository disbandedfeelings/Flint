$ErrorActionPreference = 'Continue'
$ud = Join-Path $env:APPDATA 'flint'
Remove-Item (Join-Path $ud 'crash.log') -Force -ErrorAction SilentlyContinue

# --- NSIS installer ---
$target = Join-Path $env:TEMP 'flint-install-test'
Remove-Item $target -Recurse -Force -ErrorAction SilentlyContinue
$i = Start-Process -FilePath 'release\Flint-Setup-1.0.0-x64.exe' -ArgumentList '/S', "/D=$target" -PassThru -Wait
$exe = Join-Path $target 'Flint.exe'
$filesOk = (Test-Path $exe) -and (Test-Path (Join-Path $target 'resources\app.asar'))
$p = Start-Process -FilePath $exe -PassThru -RedirectStandardError "$env:TEMP\i-err.log" -RedirectStandardOutput "$env:TEMP\i-out.log"
$alive = @(); for ($n=0; $n -lt 5; $n++) { Start-Sleep -Seconds 3; $alive += [bool](Get-Process -Id $p.Id -ErrorAction SilentlyContinue) }
Write-Host ("installer exit={0} files={1} app-alive={2}" -f $i.ExitCode, $filesOk, ($alive -contains $true))
Get-Process Flint -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 3

# --- Portable ---
$q = Start-Process -FilePath 'release\Flint-Portable-1.0.0-x64.exe' -PassThru -RedirectStandardError "$env:TEMP\pt-err.log" -RedirectStandardOutput "$env:TEMP\pt-out.log"
$ok = $false
for ($n=0; $n -lt 25; $n++) {
  Start-Sleep -Seconds 3
  $k = Get-Process Flint -ErrorAction SilentlyContinue
  if ($k) { $ok = $true; Write-Host ("portable app running after {0}s ({1} processes)" -f (($n+1)*3), $k.Count); break }
}
Write-Host ('portable started: ' + $ok)
Get-Process Flint -ErrorAction SilentlyContinue | Stop-Process -Force
Write-Host ('new crash entries: ' + ((Get-Content (Join-Path $ud 'crash.log') -ErrorAction SilentlyContinue | Measure-Object -Line).Lines))
