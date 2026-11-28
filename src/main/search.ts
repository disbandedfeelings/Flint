import path from 'node:path';
import fs from 'node:fs/promises';

export interface SearchResults {
  results: string[];
  visited: number;
  bytesVisited: number;
  capped: boolean;
}

const MAX_VISITED = 100_000;
const MAX_MATCHES = 500;
const TIME_BUDGET_MS = 100_000;
const MAX_DEPTH = 20;
const SKIP_DIRS = new Set(['node_modules', '.git', 'AppData', '$Recycle.Bin', 'System Volume Information', 'Windows']);
const CONTENT_EXT = /\.(txt|md|log|json|csv|py|js|ts|html)$/i;

/**
 * Bounded recursive file search: matches on file name (always) and file
 * content (for text-like extensions, only when no minSize filter is set).
 * Stops early at the visit/match/time caps and reports `capped`.
 */
export async function searchFiles(root: string, query: string, minSize: number): Promise<SearchResults> {
  const needle = query.toLowerCase();
  const matches: string[] = [];
  let visited = 0, bytesVisited = 0;
  const deadline = Date.now() + TIME_BUDGET_MS;
  const over = () => visited >= MAX_VISITED || matches.length >= MAX_MATCHES || Date.now() > deadline;
  const walk = async (dir: string, depth: number): Promise<void> => {
    if (over() || depth > MAX_DEPTH) return;
    let entries: any[] = [];
    try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (over()) return;
      visited++;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (!e.name.startsWith('.') && !SKIP_DIRS.has(e.name)) await walk(p, depth + 1);
        continue;
      }
      if (!e.isFile()) continue;
      if (minSize) {
        try { const st = await fs.stat(p); if (st.size >= minSize) { matches.push(`${p} (${st.size} bytes)`); bytesVisited += st.size; } } catch { }
      }
      if (needle) {
        if (e.name.toLowerCase().includes(needle)) matches.push(p);
        else if (!minSize && CONTENT_EXT.test(e.name)) {
          try { if ((await fs.readFile(p, 'utf8')).toLowerCase().includes(needle)) matches.push(p + ' (content)'); } catch { }
        }
      }
    }
  };
  await walk(root, 0);
  return { results: matches, visited, bytesVisited, capped: over() };
}
