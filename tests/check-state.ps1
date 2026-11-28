$ErrorActionPreference = 'Continue'
Get-Process Flint -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 2
$ud = Join-Path $env:APPDATA 'flint'
$before = if (Test-Path (Join-Path $ud 'flint.json')) { Get-Content (Join-Path $ud 'flint.json') -Raw } else { '<missing>' }
Write-Host '--- before ---'
Write-Host $before.Substring(0, [Math]::Min(400, $before.Length))
Write-Host '--- launch ---'
$p = Start-Process -FilePath 'release\win-unpacked\Flint.exe' -PassThru
Start-Sleep -Seconds 12
Write-Host ('alive: ' + [bool](Get-Process -Id $p.Id -ErrorAction SilentlyContinue))
Write-Host ('settings file exists: ' + (Test-Path (Join-Path $ud 'flint.json')))
Get-Process Flint -ErrorAction SilentlyContinue | Stop-Process -Force
