$ErrorActionPreference = 'Continue'
$target = Join-Path $env:TEMP 'flint-install-test'
Remove-Item $target -Recurse -Force -ErrorAction SilentlyContinue
$p = Start-Process -FilePath 'release\Flint-Setup-1.0.0-x64.exe' -ArgumentList '/S', "/D=$target" -PassThru -Wait
Write-Host ('installer exit code: ' + $p.ExitCode)
Get-ChildItem $target -ErrorAction SilentlyContinue | Select-Object -First 12 Name,Length | Format-Table
Write-Host ('Flint.exe present: ' + (Test-Path (Join-Path $target 'Flint.exe')))
Write-Host ('app.asar present: ' + (Test-Path (Join-Path $target 'resources\app.asar')))
