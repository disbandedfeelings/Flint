import { execFile } from 'node:child_process';

/**
 * Names of apps registered in the Windows Start Menu, used to give the agent
 * context about what is installed. Returns [] on non-Windows or on failure.
 */
export function listStartAppNames(): Promise<string[]> {
  if (process.platform !== 'win32') return Promise.resolve([]);
  return new Promise(resolve => {
    execFile('powershell.exe',
      ['-NoProfile', '-Command', '(Get-StartApps | Select-Object -ExpandProperty Name) -join ", "'],
      { timeout: 10000 },
      (_e, out: string) => resolve(_e ? [] : out.split(/,\s*/).filter(Boolean)));
  });
}
