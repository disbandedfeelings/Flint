import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';
import fssync from 'node:fs';
import { shell } from 'electron';
import type { NoteContent, NoteMeta } from '../shared/types';

export interface NoteSearchHit { name: string; snippet: string }

/** Extract [[wikilink]] targets from markdown content. */
export function extractLinks(content: string): string[] {
  const out = new Set<string>();
  const re = /\[\[\s*([^\]\n|]+?)\s*(?:\|[^\]]*)?\]\]/g;
  for (const m of content.matchAll(re)) {
    const target = m[1].trim();
    if (target) out.add(target);
  }
  return [...out].slice(0, 200);
}

export const NOTES_ROOT = path.join(os.homedir(), 'Flint', 'notes');
const MAX_NOTE_BYTES = 2 * 1024 * 1024;

const now = () => new Date().toISOString();

/** Extract `#tag` tokens from markdown content (first heading excluded). */
export function extractTags(content: string): string[] {
  const tags = new Set<string>();
  for (const m of content.matchAll(/(?:^|\s)#([A-Za-z][\w-]{0,39})/g)) tags.add(m[1].toLowerCase());
  return [...tags].slice(0, 20);
}

/**
 * File-backed markdown vault. Notes are plain `.md` files under
 * `~/Flint/notes`; the file name (without extension) is the note identity.
 * All names are validated to stay inside the vault root.
 */
export class NotesStore {
  constructor(private root = NOTES_ROOT) { }

  private resolve(name: unknown): string {
    if (typeof name !== 'string' || !name.trim()) throw new Error('Note name is required');
    const clean = name.trim().replace(/\\/g, '/').replace(/^\/+/, '');
    if (clean.includes('..') || clean.includes('\0') || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(clean))
      throw new Error('Invalid note name');
    if (!clean.toLowerCase().endsWith('.md')) throw new Error('Notes must be .md files');
    const abs = path.resolve(this.root, clean);
    const rel = path.relative(this.root, abs);
    if (rel.startsWith('..') || path.isAbsolute(rel)) throw new Error('Note path escapes the vault');
    return abs;
  }

  async ensure(): Promise<void> { await fs.mkdir(this.root, { recursive: true }); }

  async list(): Promise<NoteMeta[]> {
    await this.ensure();
    const out: NoteMeta[] = [];
    const walk = async (dir: string, depth: number) => {
      if (depth > 8) return;
      let entries;
      try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { return; }
      for (const e of entries) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) { if (!e.name.startsWith('.')) await walk(p, depth + 1); continue; }
        if (!e.isFile() || !e.name.toLowerCase().endsWith('.md')) continue;
        try {
          const s = await fs.stat(p);
          const head = await fs.readFile(p, 'utf8').catch(() => '');
          out.push({
            name: path.relative(this.root, p).replace(/\\/g, '/'),
            path: p,
            size: s.size,
            modified: s.mtime.toISOString(),
            tags: extractTags(head.slice(0, 8192))
          });
        } catch { }
      }
    };
    await walk(this.root, 0);
    return out.sort((a, b) => a.name.localeCompare(b.name));
  }

  async read(name: string): Promise<NoteContent> {
    const p = this.resolve(name);
    const content = await fs.readFile(p, 'utf8');
    if (Buffer.byteLength(content, 'utf8') > MAX_NOTE_BYTES) throw new Error('Note exceeds the 2 MB limit');
    const s = await fs.stat(p);
    return { name: name.trim().replace(/\\/g, '/'), path: p, content, size: s.size, modified: s.mtime.toISOString(), tags: extractTags(content) };
  }

  async write(name: string, content: unknown): Promise<void> {
    if (typeof content !== 'string') throw new Error('Note content must be text');
    if (Buffer.byteLength(content, 'utf8') > MAX_NOTE_BYTES) throw new Error('Note exceeds the 2 MB limit');
    const p = this.resolve(name);
    await fs.mkdir(path.dirname(p), { recursive: true });
    const tmp = `${p}.${process.pid}.tmp`;
    await fs.writeFile(tmp, content, 'utf8');
    await fs.rename(tmp, p);
  }

  async remove(name: string): Promise<void> {
    const p = this.resolve(name);
    await shell.trashItem(p);
  }

  /** Case-insensitive substring search over note names and content. */
  async search(query: unknown): Promise<NoteSearchHit[]> {
    if (typeof query !== 'string' || !query.trim()) throw new Error('Search query is required');
    const needle = query.trim().toLowerCase();
    if (needle.length > 200) throw new Error('Search query is too long');
    const hits: NoteSearchHit[] = [];
    for (const meta of await this.list()) {
      if (hits.length >= 100) break;
      if (meta.name.toLowerCase().includes(needle)) {
        hits.push({ name: meta.name, snippet: '' });
        continue;
      }
      try {
        const note = await this.read(meta.name);
        const idx = note.content.toLowerCase().indexOf(needle);
        if (idx < 0) continue;
        const start = Math.max(0, idx - 60);
        hits.push({ name: meta.name, snippet: note.content.slice(start, idx + needle.length + 60).replace(/\s+/g, ' ').trim() });
      } catch { }
    }
    return hits;
  }

  /** Names of notes whose content links to `target` via [[target]]. */
  async backlinks(target: string): Promise<string[]> {
    const wanted = target.trim().replace(/\.md$/i, '').toLowerCase();
    if (!wanted) return [];
    const out: string[] = [];
    for (const meta of await this.list()) {
      try {
        const note = await this.read(meta.name);
        if (extractLinks(note.content).some(l => l.toLowerCase() === wanted || l.toLowerCase() === wanted + '.md')) out.push(meta.name);
      } catch { }
    }
    return out;
  }

  /**
   * Watch the vault for external edits (other editors, git pulls, sync tools).
   * Returns a watcher whose changes are debounced into `onChange` callbacks.
   * Returns null when the platform cannot watch recursively.
   */
  watch(onChange: () => void): fssync.FSWatcher | null {
    try {
      fssync.mkdirSync(this.root, { recursive: true });
      let timer: NodeJS.Timeout | null = null;
      const watcher = fssync.watch(this.root, { recursive: true }, () => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(onChange, 300);
      });
      watcher.on('error', () => { try { watcher.close(); } catch { } });
      return watcher;
    } catch { return null; }
  }

  /** Open (or create) today's daily note, named YYYY-MM-DD.md. */
  async today(): Promise<NoteContent> {
    const name = new Date().toISOString().slice(0, 10) + '.md';
    try { return await this.read(name); } catch { }
    const heading = name.replace(/\.md$/i, '');
    await this.write(name, '# ' + heading + '\n\n');
    return this.read(name);
  }

  async rename(from: string, to: unknown): Promise<void> {
    const src = this.resolve(from);
    const dst = this.resolve(to);
    if (src === dst) return;
    await fs.mkdir(path.dirname(dst), { recursive: true });
    await fs.rename(src, dst);
  }
}
