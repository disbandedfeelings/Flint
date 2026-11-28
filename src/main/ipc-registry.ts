import type { IpcMainInvokeEvent } from 'electron';

export type InvokeHandler = (event: IpcMainInvokeEvent, ...args: any[]) => unknown;
export type RegisterHandler = (channel: string, handler: InvokeHandler) => void;

/**
 * Small wrapper around ipcMain.handle that makes duplicate registrations and
 * forgotten channels impossible to miss. The Electron dependency is injected
 * (lazily by default) so the registry can be unit tested without Electron.
 */
export class ChannelRegistry {
  private readonly channels = new Set<string>();
  private readonly register: RegisterHandler;

  constructor(register?: RegisterHandler) {
    this.register = register || ((channel, handler) => {
      const { ipcMain } = require('electron') as typeof import('electron');
      ipcMain.handle(channel, handler);
    });
  }

  handle(channel: string, handler: InvokeHandler): void {
    if (!channel || typeof channel !== 'string') throw new Error('IPC channel name is required');
    if (this.channels.has(channel)) throw new Error(`Duplicate IPC channel registration: ${channel}`);
    this.channels.add(channel);
    this.register(channel, handler);
  }

  has(channel: string): boolean {
    return this.channels.has(channel);
  }

  list(): string[] {
    return [...this.channels].sort();
  }

  missing(expected: readonly string[]): string[] {
    return expected.filter(channel => !this.channels.has(channel));
  }

  extra(expected: readonly string[]): string[] {
    const allowed = new Set(expected);
    return this.list().filter(channel => !allowed.has(channel));
  }

  assertComplete(expected: readonly string[]): void {
    const missing = this.missing(expected);
    const extra = this.extra(expected);
    if (missing.length || extra.length) {
      const parts = [
        missing.length ? `missing: ${missing.join(', ')}` : '',
        extra.length ? `unexpected: ${extra.join(', ')}` : ''
      ].filter(Boolean);
      throw new Error(`IPC channel contract mismatch (${parts.join('; ')})`);
    }
  }
}
