# Accessibility notes

Flint's UI is a custom canvas + DOM hybrid; this document records the current
state and known gaps honestly.

## What exists

- Semantic-ish controls: real `<button>`/`<input>`/`<select>` elements with
  `aria-label` on icon-only buttons (stop, attach, mic, zoom controls).
- `:focus-visible` styling with a high-contrast amber outline.
- Keyboard navigation: `Alt+1..9` switches views; command island is a real
  form (`submit` on Enter).
- `prefers-reduced-motion` is **not** currently honored — the black-hole
  canvas animates continuously. Tracked as a known gap.

## Known gaps

- The knowledge-map canvas is `aria-label`-only; its node labels are not
  keyboard-focusable.
- Several views rely on color (amber/green status dots) without text
  equivalents in a few spots.
- Font is a single display family (Bricolage Grotesque) with system-ui
  fallback; no user font-size setting yet.
- Approval prompts use native `confirm()`/`prompt()` dialogs — functional but
  not styled or fully accessible.

## Recommendations

- Add a `prefers-reduced-motion` media query that freezes the canvas.
- Replace critical `confirm()`/`prompt()` flows with in-app dialogs.
- Add font-size and contrast settings under Settings → Core.
