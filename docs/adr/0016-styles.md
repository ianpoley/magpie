# ADR 0016: Design tokens and styles

- Status: accepted
- Date: 2026-11-21

## Context

Magpie keeps no comments in its code. The decisions below used to be comments next to the code they explain. Each one records something the code cannot say by itself: why it was done this way, a rule from an outside system, or an invariant that must hold. Each entry names the file and the symbol it applies to, and links to where the comment last appeared, at commit `7ec16b3`.

When the code changes, update or remove the entry here in the same commit.

## Decisions

### `apps/web/src/app/globals.css`

#### 0016.1 `Murmur design system header`

Magpie design system — "Murmur". See apps/web/DESIGN.md for the rationale and rules. Every color is OKLCH, and every text/background pair (including each sidebar gradient stop) is ≥ 4.5:1 WCAG. Light only for now; dark mode is to be derived by remapping these roles.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/apps/web/src/app/globals.css#L6-L10)

#### 0016.2 `--color-canvas/ink tokens`

surfaces + ink: a dawn sky, blue-grey ink (H 255) on cool canvas, warm sunken and lines (H 60)

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/apps/web/src/app/globals.css#L22)

#### 0016.3 `--color-primary tokens`

primary: sunrise burnt orange; white on it stays >= 4.5:1 through the gradient

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/apps/web/src/app/globals.css#L30)

#### 0016.4 `--color-bm/--color-like tokens`

collections: bookmarks = indigo, likes = rose (never reads as the orange primary)

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/apps/web/src/app/globals.css#L37)

#### 0016.5 `--color-chip tokens`

topic chips: one warm neutral for every area; "possible" marks an unsure match

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/apps/web/src/app/globals.css#L49)

#### 0016.6 `--color-success tokens`

success: teal-cyan, so "it worked" never reads as the primary action

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/apps/web/src/app/globals.css#L55)

#### 0016.7 `--color-side tokens`

sidebar: dawn indigo into slate (blue hues, never purple), warmed by a faint sunrise at the bottom

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/apps/web/src/app/globals.css#L59)

#### 0016.8 `bird ink :root vars`

```text
---- the pixel magpie's inks ----------------------------------------
Read by the flock's canvas and the SVG sprites, never as utilities, so they sit outside @theme
(which only emits the variables a utility uses).
```

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/apps/web/src/app/globals.css#L172-L174)

#### 0016.9 `.side-scope`

Sidebar: every UI SDK part inside reads its colors from the ink that sits on the gradient.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/apps/web/src/app/globals.css#L245)

#### 0016.10 `.side-scope mark`

The sidebar's light ink would vanish on the highlight.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/apps/web/src/app/globals.css#L324)

#### 0016.11 `.side-scope .truncate > mark`

A name is never cut inside a match: the ellipsis takes the sidebar's light ink, which the highlight would hide. A match that does not fit goes whole.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/apps/web/src/app/globals.css#L328)

#### 0016.12 `.flock-sky`

The sky: fixed over main's box, behind the content column (z-index 1). Low-res and scaled up, so every bird is crisp pixels.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/apps/web/src/app/globals.css#L348)

#### 0016.13 `.orbit-face`

Facing: the sprite faces right; the bird flies left along the bottom of its orbit and right along the top.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/apps/web/src/app/globals.css#L413)

#### 0016.14 `.pinned-row`

The tool row picks up a frosted sky once it is pinned to the top, so the list reads clearly as it slides under.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/apps/web/src/app/globals.css#L423)

#### 0016.15 `.post-li motion`

```text
---- post list motion (components/post-list.tsx) ---------------------
Removing a post fades it out, then closes its gap. Undo opens the gap, then
fades it back. A match an Ask finds while you watch rises in. Nothing else
in the list moves: typing, filtering, sorting and j/k stay instant.
```

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/apps/web/src/app/globals.css#L435-L438)

#### 0016.23 `--color-scrim`

A `color-mix()` tint that the web app wrote more than once with the same value has a token in the `@theme inline` block of `globals.css`: `--color-scrim` behind media badges, `--color-control-hover` under a header control on hover, `--color-rule` and `--color-rule-soft` for hairlines, and `--shadow-notice-dot` for the ring of the update dot. `inline` puts the same expression into the utility, so each class gives the declaration its old arbitrary value gave. A tint that appears once stays where it is. Until 2026-11-28 the 14 sites wrote the expressions out, and the owner chose a token for each exact repeat.

### `apps/web/src/components/category-menu.tsx`

#### 0016.16 `CategoryMenuTrigger`

On the selected row's wash the muted ink falls under 4.5:1, as it does for the count.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/apps/web/src/components/category-menu.tsx#L67)

### `apps/web/src/components/category-tree.tsx`

#### 0016.17 `COUNT`

On the selected row's wash the muted ink falls under 4.5:1, so the count takes the full ink there.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/apps/web/src/components/category-tree.tsx#L25)

### `apps/web/src/components/styles.ts`

#### 0016.18 `pageColors`

Popups mounted inside the sidebar read the page's colors, not the ink that sits on the gradient.

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/apps/web/src/components/styles.ts#L20)

#### 0016.22 `alertBody`

A class string that plays one role in several components has a name here. `alertBody` is the text under the title of an alert dialog (five sites). `inlineError` is the red line under a form (four sites). `textLink` is a link inside a sentence (three sites). A component uses the name, so a change to the role is one edit.

Only strings that were the same character for character got a name. Two strings that look alike but differ, such as the three soft buttons, stay apart until a design pass says that they are one role. A string that repeats by chance in unlike places, such as the small muted text of a field hint and of the update notice, has no name.

### `apps/web/src/lib/author-hues.ts`

#### 0016.19 `AUTHOR_HUES`

Author hue family: 8 hues at equal lightness, each at the same fraction of its own sRGB chroma ceiling (bg 80%, fg/ring 90%), so they read as equally vivid. fg on bg ≥ 4.5:1. Use: tint an author's avatar background (bg), their name (fg), and the avatar ring (ring).

[Original comment](https://github.com/ianpoley/magpie/blob/7ec16b34a3a0cf685ba340649b08c1b5a07292d1/apps/web/src/lib/author-hues.ts#L1-L3)

### `apps/web/src/app/globals.css`

#### 0016.20 `--color-answer-*`, `bg-answer`, `bg-answer-field`

The answer card's surface: dusk plum to rose, with the sidebar's sunrise glow. It differs from the sidebar's indigo so the edge of the card behind reads as another card. Contrast of the sidebar inks on it, computed 2026-11-22: `side-ink` is 14.1:1 on the darkest stop and 10.3:1 on the lightest; `side-muted` is 10.0:1 and 7.3:1. In the glow's brightest corner they are 7.8:1 and 5.5:1. The question field sits in that corner, so it is filled darker (`bg-answer-field`) and not with `bg-side-hover`, on which muted placeholder text fell to 3.9:1.

#### 0016.21 `.deck`

The shuffle's values are the `--deck-*` properties: 350ms, a 12px peek, a 0.96 back card and 42% travel. The duration is the user's: the prototype ran at 460ms and they asked for 350ms. The other three are the prototype's starting values, which the user saw and did not change in writing. `z-index` is stepped inside the keyframes, at the moment the travelling card is clear of the other. The front card holds full size until then: when both cards were smaller at once, the page showed round them as a light edge. `--shadow-cited` is the ring on a post a source chip points at.
