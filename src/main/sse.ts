/**
 * Incremental parser for OpenAI-style SSE streams (chat completions).
 * Each call consumes one `data:`-delimited event block and accumulates text
 * deltas plus streamed tool-call fragments.
 */
export interface SseDelta {
  content: string;
  calls: Map<number, { id: string; type: string; function: { name: string; arguments: string } }>;
}

export function parseSseChunk(raw: string): SseDelta {
  const out: SseDelta = { content: '', calls: new Map() };
  for (const line of raw.split(/\r?\n/)) {
    if (!line.startsWith('data:')) continue;
    const data = line.slice(5).trim();
    if (data === '[DONE]') continue;
    try {
      const j = JSON.parse(data), d = j.choices?.[0]?.delta;
      if (d?.content) out.content += d.content;
      for (const c of d?.tool_calls || []) {
        const prev = out.calls.get(c.index) || { id: '', type: 'function', function: { name: '', arguments: '' } };
        if (c.id) prev.id = c.id;
        if (c.function?.name) prev.function.name += c.function.name;
        if (c.function?.arguments) prev.function.arguments += c.function.arguments;
        out.calls.set(c.index, prev);
      }
    } catch { }
  }
  return out;
}
