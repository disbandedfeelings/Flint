$ErrorActionPreference = 'Continue'
$dir = Join-Path $env:TEMP 'flint-install-test'
$env:ELECTRON_ENABLE_LOGGING = '1'
$out = Join-Path $env:TEMP 'inst-out.log'; $err = Join-Path $env:TEMP 'inst-err.log'
Remove-Item $out,$err -Force -ErrorAction SilentlyContinue
$p = Start-Process -FilePath (Join-Path $dir 'Flint.exe') -PassThru -RedirectStandardOutput $out -RedirectStandardError $err
Start-Sleep -Seconds 10
Write-Host ('exit: ' + $p.ExitCode + '  alive: ' + [bool](Get-Process -Id $p.Id -ErrorAction SilentlyContinue))
Write-Host '--- stderr ---'; Get-Content $err -ErrorAction SilentlyContinue
Write-Host '--- stdout ---'; Get-Content $out -ErrorAction SilentlyContinue
Get-Process Flint -ErrorAction SilentlyContinue | Stop-Process -Force
