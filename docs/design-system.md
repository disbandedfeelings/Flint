# Design system

Flint's interface is a single dark theme built on CSS custom properties in
`src/renderer/styles.css`. All values come from tokens — never hard-code a
color, spacing step, radius or font size in a component.

## Tokens

| Group | Tokens | Notes |
| --- | --- | --- |
| Color | `--bg --ink --dim --faint --gl --ln --hl --am --am-deep --am-ink --ok --bad --shd` | Warm ink on near-black; amber is the only accent. |
| Spacing | `--s1`…`--s16` (4px base) | Use for padding, margin and gap only — not geometry. |
| Radii | `--r-xs --r-sm --r-md --r-lg --r-xl --r-pill` | Pills for chips/buttons, xl for the floating islands. |
| Type | `--fs-xs`…`--fs-display` | Bricolage Grotesque; `--faint` for secondary labels. |
| Motion | `--eas --spr` | `--eas` for fades, `--spr` (slight overshoot) for islands. |

## Components

- `.pn` — glass panel. Headings inside are quiet uppercase labels (`h3`).
- `.btn` / `.btn.p` — ghost and primary (amber gradient). `:disabled` and
  `:active` states are built in.
- `.chip` / `.chip.on` — filters and tags; `.on` is the amber selected state.
- `.ib` — round icon button used in the island toolbars.
- `.sb` — pill input/select; `select.sb` gets a chevron automatically.
- `.tg` — toggle switch.
- `.row` — list row with hairline divider and 40px minimum height.
- `.empty` — empty state: `.eic` icon + title + hint + optional action.
- `.skel` — shimmer placeholder while data loads.
- `.bar` — thin utilization bar for stat cards.
- `.md` — rendered markdown inside assistant bubbles.
- `.noteedit` / `.noteprev` — notes editor and preview surfaces.
- `#keys` — shortcuts overlay (`?` or F1).

## Views

Ten sections share one shell: the nav island (`#nav`), the command island
(`#cmd`) and full-screen `.v` panes. Views render through `R(id)`; the
integration module replaces prototype drawers with live data. Keep view
markup semantic — panels, rows, chips — and let the classes do the styling.

## Motion rules

- Micro-interactions: `.2s` color/transform, `--spr` for anything that moves
  distance (islands, hover lifts).
- `prefers-reduced-motion` collapses all animation — do not add JS-driven
  motion that bypasses it.
- The canvas background is decorative; never block interaction with it.
