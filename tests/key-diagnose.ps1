$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$script = @'
const path = require('node:path');
const fs = require('node:fs');
const { app, safeStorage } = require('electron');

app.setName('flint');
app.whenReady().then(async () => {
  const out = [];
  const log = (...a) => out.push(a.join(' '));
  try {
    log('electron', process.versions.electron);
    log('platform', process.platform, process.arch);
    log('userData', app.getPath('userData'));
    log('safeStorage available:', safeStorage.isEncryptionAvailable());
    log('backend guess:', process.platform === 'win32' ? 'DPAPI (win32)' : 'other');
    if (safeStorage.isEncryptionAvailable()) {
      const enc = safeStorage.encryptString('gsk_test_validation_key_1234567890');
      log('encrypt ok, bytes:', enc.length, 'prefix:', enc.slice(0, 4).toString('hex'));
      const dec = safeStorage.decryptString(Buffer.from(enc.toString('base64'), 'base64'));
      log('decrypt roundtrip ok:', dec === 'gsk_test_validation_key_1234567890');
    }
    // Mirror SecurityRuntime.persist/key exactly
    const storePath = path.join(app.getPath('userData'), 'flint.json');
    let old = {};
    try { old = JSON.parse(fs.readFileSync(storePath, 'utf8')); } catch (e) { log('read store: none'); }
    const encrypted = safeStorage.encryptString('gsk_test_validation_key_1234567890').toString('base64');
    fs.mkdirSync(path.dirname(storePath), { recursive: true });
    fs.writeFileSync(storePath, JSON.stringify({ ...old, apiKey: encrypted }, null, 2), 'utf8');
    log('write store ok');
    const d = JSON.parse(fs.readFileSync(storePath, 'utf8'));
    log('stored apiKey length:', (d.apiKey || '').length);
    const restored = safeStorage.decryptString(Buffer.from(d.apiKey, 'base64'));
    log('restored from file ok:', restored === 'gsk_test_validation_key_1234567890');
    // Groq network reachability independent of the key
    try {
      const r = await fetch('https://api.groq.com/openai/v1/models', { headers: { Authorization: 'Bearer invalid' }, signal: AbortSignal.timeout(10000) });
      log('groq reachable, status without key:', r.status);
    } catch (e) {
      log('groq fetch failed:', e && e.message);
    }
  } catch (e) {
    log('DIAGNOSTIC ERROR:', e && (e.stack || e.message));
  }
  fs.writeFileSync(path.join(process.cwd(), 'diag-out.txt'), out.join('\n'), 'utf8');
  app.exit(0);
});
'@
Set-Content -Encoding UTF8 diag-script.js $script
$env:ELECTRON_RUN_AS_NODE = ''
& .\node_modules\electron\dist\electron.exe .\diag-script.js
Start-Sleep -Seconds 3
Get-Content diag-out.txt -ErrorAction SilentlyContinue
Remove-Item diag-script.js, diag-out.txt -Force -ErrorAction SilentlyContinue
