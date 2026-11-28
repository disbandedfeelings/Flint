export default async function run(page) {
  await page.addInitScript(() => {
    window.__calls = [];
    window.flint = {
      getConfig: async () => ({ model: 'm', permissionMode: 'ask-risky', fullTrust: false, autoLaunch: false }),
      setApiKey: async (k) => { window.__calls.push(['setApiKey', k]); return { hasKey: true, keyHint: 'abcd', backend: 'DPAPI' }; },
      removeApiKey: async () => ({ hasKey: false }),
      getKeyStatus: async () => ({ hasKey: false, encryptionAvailable: true, backend: 'DPAPI' }),
      listModels: async () => { window.__calls.push(['listModels']); return ['m1', 'm2']; },
      setModel: async () => { }, setPermissionMode: async () => ({}), confirmFullTrust: async () => true,
      setAutoLaunch: async () => { }, getModels: async () => [], runAgent: async () => 'ok', stopRun: async () => { },
      approve: async () => { }, onAgentEvent: () => () => { }, onKillHotkey: () => () => { },
      getSystemInfo: async () => ({ ok: true, output: '{}' }), listProcesses: async () => ({ ok: true, output: '[]' }),
      listApplications: async () => [], launchApp: async () => { }, killProcess: async () => { },
      listDir: async () => [], pickFolder: async () => null, organizePreview: async () => [],
      organizeApply: async () => 'id', undoOrganization: async () => { }, getAuditLog: async () => [],
      getChats: async () => [], deleteChat: async () => { }, saveChatMessage: async () => { },
      getWorkflows: async () => [], saveWorkflow: async () => 'id', deleteWorkflow: async () => { }, runWorkflow: async () => { },
      takeScreenshot: async () => '', recordAndTranscribe: async () => '', setWindowState: async () => { }
    };
  });

  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('#core');
  await page.waitForTimeout(400);

  const hasWindowBridge = await page.evaluate(() => typeof window.flint);
  const nativeExpr = await page.evaluate(() => {
    // nativeFlint is a top-level const, not reachable from here; detect indirectly.
    return [...document.scripts].map(s => s.src ? s.src.split('/').pop() : 'inline:' + (s.textContent || '').slice(0, 40));
  });

  await page.evaluate(() => document.querySelector('#nvl [data-v="settings"]').click());
  await page.waitForTimeout(500);

  const before = await page.evaluate(() => document.querySelector('#v-settings #gs')?.textContent);
  await page.evaluate(() => { document.querySelector('#v-settings #gk').value = 'gsk_testkey1234567890abcdef'; });

  // Capture every listener outcome by wrapping the bridge calls and observing.
  const clicked = await page.evaluate(() => {
    const b = document.querySelector('#v-settings [data-a="gsv"]');
    b.click();
    return b.outerHTML.slice(0, 160);
  });
  await page.waitForTimeout(900);

  return {
    hasWindowBridge,
    scripts: nativeExpr,
    buttonHtml: clicked,
    statusBefore: before,
    statusAfter: await page.evaluate(() => document.querySelector('#v-settings #gs')?.textContent),
    calls: await page.evaluate(() => window.__calls),
    keyRow: await page.evaluate(() => !!document.querySelector('#v-settings #gks'))
  };
}
