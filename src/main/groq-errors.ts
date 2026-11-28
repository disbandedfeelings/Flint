/** Map a failed Groq HTTP response to a user-safe message. */
export async function groqErrorMessage(r: Response): Promise<string> {
  let message = `HTTP ${r.status}`;
  try { const j: any = await r.json(); message = j?.error?.message || message; } catch { }
  if (r.status === 401) return 'Key rejected (401). Check the key in Settings.';
  if (r.status === 429) return 'Rate limited (429). Groq asked us to slow down; wait a moment and retry.';
  if (r.status === 403) return 'Groq denied this request (403). The key may not have access to that model.';
  if (r.status === 404) return `Groq model or endpoint not found (404): ${message}`;
  return `Groq request failed (${r.status}): ${message}`;
}
