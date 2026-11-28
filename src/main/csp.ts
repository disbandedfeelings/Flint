/**
 * Content-Security-Policy applied to the renderer via onHeadersReceived.
 * Kept in one place so the meta-tag copy in index.html and this header can
 * never drift apart silently.
 */
export const RENDERER_CSP = [
  "default-src 'self' data: blob:",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
  "frame-src 'none'"
].join('; ') + ';';
