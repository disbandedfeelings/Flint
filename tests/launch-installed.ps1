$ErrorActionPreference = 'Continue'
Get-Process Flint -ErrorAction SilentlyContinue | Stop-Process -Force
$exe = Join-Path $env:TEMP 'flint-install-test\Flint.exe'
$p = Start-Process -FilePath $exe -PassThru
Start-Sleep -Seconds 8
$all = Get-Process | Where-Object { $_.ProcessName -like 'Flint*' -or ($_.Path -and $_.Path -like '*flint-install-test*') }
Write-Host ('processes with the installed path: ' + $all.Count)
$all | Select-Object Id,ProcessName,@{n='MemMB';e={[math]::Round($_.WorkingSet/1MB)}} | Format-Table
Write-Host ('launcher process alive: ' + [bool](Get-Process -Id $p.Id -ErrorAction SilentlyContinue))
Write-Host ('userData written: ' + (Test-Path (Join-Path $env:APPDATA 'Flint')))
Write-Host ('audit log dir: ' + (Test-Path (Join-Path $env:USERPROFILE '.flint')))
$all | Stop-Process -Force -ErrorAction SilentlyContinue
