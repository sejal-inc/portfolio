# Design system

The full, browsable version (every chapter, slide layouts, chart kit, motion
catalogue) is the “Portfolio Design System” page: https://claude.ai/artifact/2Ln1BbnSpEj84BnhFqpTK6

The single source of truth is the `:root` block at the top of `assets/css/main.css`.
Every page uses those tokens; nothing below them should hard-code a size, colour,
radius or gap. Change a token, not a value.

## 1. Requirements

**What it has to do**
- Make every page feel like one site: same type steps, same spacing rhythm, same
  button, same corners.
- Give each homepage section exactly one screen (title and content seen together).
- Keep the cursor visible on every surface.

**Constraints**
- Free and open source only; fast to load (no build step, self-hosted fonts).
- Palette is fixed: white page, cream surfaces, ink, pink accent used sparingly.
- Thin, light display type (Sejal's preference), but with a real hierarchy.

## 2. Evidence: what the reference sites do (measured at 1440px wide)

| Role                 | Double Play | Huge    | Collins | Ragged Edge | Jack Elder | **Ours** |
|----------------------|-------------|---------|---------|-------------|------------|----------|
| One big statement    | 72          | 96–145  | 72      | 82          | 88         | **80**   |
| Section title        | 58          | 57      | 36–40   | 78          | 56         | **56**   |
| Project/panel title  | 23          | 43      | 28      | 40          | 48         | **33**   |
| Card title, numbers  | 23          | 25–32   | 28      | 20–40       | 24–32      | **26**   |
| Body                 | 17          | 19      | 16      | 20          | 16         | **17**   |
| Small, nav           | 13–15       | 14–16   | 14      | 14–16       | 16         | **14**   |
| Caption              | 12          | —       | 12      | 12          | —          | **12**   |

Patterns: steps of about 1.25–1.33x; section titles around 56px; only one
statement per screen goes bigger; tight tracking on large sizes; four of the
five pair a sans with a serif or italic accent.

## 3. Tokens

**Colour**: (soft by design: no pure black, no hard edges; dark areas are inset with rounded corners) `--paper` #FFF page · `--cream` #F7F5F0 surfaces (cards, tiles; after
Huge's #FAF8F4 and Collins' #F8F8F7) · `--cream-2` #EFECE5 hover · `--ink` #1D1B1C ·
`--ink-soft` #6E6764 secondary text · `--on-dark` #F7F5F0 text on ink · `--pink` #FF0592
accent only.

**Type** (fluid; value at 1440px in brackets)

| Token         | Size                         | Weight | Line height | Tracking | Used for |
|---------------|------------------------------|--------|-------------|----------|----------|
| `--t-display` | clamp(40, 5.6vw, 96) (80)    | 300    | 1.0         | -0.045em | intro line, puzzle line, page heads, result numbers |
| `--t-h2`      | clamp(34, 3.9vw, 64) (56)    | 300    | 1.02        | -0.04em  | every section title, footer line, Say hi |
| `--t-h3`      | clamp(26, 2.3vw, 36) (33)    | 300    | 1.08        | -0.035em | project titles, process headlines |
| `--t-h4`      | clamp(20, 1.8vw, 28) (26)    | 300–400| 1.1         | -0.03em  | number rows, process tabs |
| `--t-lead`    | clamp(18, 1.45vw, 22) (21)   | 300    | 1.45        | -0.02em  | intro paragraphs |
| `--t-body`    | 17                           | 400    | 1.5         | -0.01em  | body |
| `--t-small`   | 14                           | 400–450| 1.5         |          | secondary text, nav, small buttons |
| `--t-caption` | 12                           | 400    | 1.35        |          | fine print under numbers |
| `--t-label`   | 11 mono, uppercase           | 400    | 1.4         | 0.14em   | labels and kickers |

**Text styles** (defined once in main.css under "Text styles"; components never set
their own font, size, weight, line height or tracking)

| Style | Font and token | Where |
|---|---|---|
| Display | Geist 300, `--t-display` | intro line, puzzle line, page heads, menu |
| Title | Geist 300, `--t-h2` | every section title, footer line, case study big lines |
| Heading | Geist 300, `--t-h3` | project titles, process headlines, number rows |
| Subheading | Geist 400, `--t-h4` | process tabs |
| Lead | Geist 300, `--t-lead` | intro paragraphs, process copy |
| Strong | Geist 500, `--t-body` | card titles |
| Small | Geist 400, `--t-small`, `--ink-soft` | descriptions, links, hints, meta |
| Caption | Geist 400, `--t-caption` | fine print under numbers, tile notes |
| Label | Mono 400, `--t-label`, uppercase | kickers, labels |
| Button / UI | Geist 450, `--t-small` | buttons, pills, cursor |
| Focus · Name | Gloock | hero wordmark, nav name |
| Focus · Number | Gloock, three sizes | result numbers, case study numbers, project stats |
| Focus · Title | Gloock, `--t-h2` | project names in Selected work |
| Focus · Subheading | Gloock, `--t-h4` | names of things on the shelf |
| Focus · Word | Gloock (`.accent`) | one word in every section title and big line; turns pink on hover |

**Space** (8-point): 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 · 128 (`--s1`…`--s10`).
`--gutter` clamp(20, 3.2vw, 48) · `--sec-top` clamp(96, 9vw, 128) (clears the nav) ·
`--sec-bottom` clamp(48, 5vw, 80) · `--title-gap` clamp(32, 3.4vw, 48).

**Fonts** (both self-hosted, both free under the Open Font License)
- **Geist** (`--sans`) does everything: nav, body, section titles, buttons, labels.
- **Gloock** (`--accent`), a sharp, high-contrast display serif, is the one voice that
  stands out. It is used only for: the name (hero wordmark and the small name in the
  nav), one accent word in a big statement (`<span class="accent">`), and key numbers
  (results cards, project numbers, case study numbers). Never for body text or titles.
- Chosen Nov 2026 after comparing nine display faces with Geist; it replaced the
  gothic (UnifrakturMaguntia). The pairing follows the reference sites: a quiet
  workhorse sans plus one distinctive face used sparingly.

**Shape** (the corner follows the content): `--r-sm` 8 for pictures, video and
mockups · `--r-md` 16 for small boxes of text or a logo (stat tiles, chart blocks,
the glass meta card, brand tiles) · `--r-lg` 28 for big text-only cards and big
surfaces (What the work moved cards, the page edge over the footer) · `--r-pill` 999
for buttons, pills and bars.

**Depth** (three shadows only, all soft and warm): `--sh-hair` an inset 1px edge for
pills · `--sh-lift` 0 40 90 −40 at 35% ink, for things that float (the page over the
footer, the lightbox grid) · `--sh-deep` 0 40 80 −24 at 60% black, for objects inside
a picture.

**Motion**: `--ease` cubic-bezier(.2,.8,.2,1) for fades and colour · `--ease-out`
cubic-bezier(.16,1,.3,1) for anything moving into place · GSAP power3.inOut for the
page sheet and snap · power3.out for case panel contents. Durations: hover
0.3s · UI 0.45s · snap 1.05s (picking up the scroll's own speed when it carries into a section) · arriving 1.3s · charts 1.8s (once fully on screen, after a 0.35s beat) · page sheet 1.4–1.6s.

## 4. Components

- **Button** (`.btn`, the only one): ink pill; a pink circle with an arrow sits at
  the start and slides to the end on hover (after Morer). Sizes: `.btn--sm` 40px
  (nav), default 52px, `.btn--xl` 80–128px (Say hi, turns pink on hover).
  `.btn--light` on dark surfaces.
- **Not out yet** (`.soon-tag`): never a button. A smaller status tag with no fill, a
  thin dashed outline and a clock icon instead of the arrow, in Small type; nothing
  to click and no hover. Used for case studies that are not published yet.
- **Pill** (`.pill`): glass navigation and filter chips only, never a call to action.
  On light pages: cream glass at 82%, hover cream-2, current page ink. Over pictures
  and dark areas: a dark frosted chip (ink at 55%) with cream text, hover cream at
  78%, current page solid cream, so the nav reads on any image.
- **Icon button** (`.icon-btn`): 48px circle for arrows.
- **Section** (`.sec`, `.sec--full`): same top and bottom space everywhere; `--full`
  makes it one screen tall with content centred. Titles (`.sec-title`) are always
  centred and always `--t-h2`.
- **Shelf** (`.shelf3d`, "What I bring"): real objects and books on a slow conveyor
  shelf, every pair the same edge-to-edge distance apart (18px). Each object rests
  in a side view. Hover one and it turns (76–120°, always the same way) to its exact
  front, never its back; a round one, the bulb, also leans toward you. The room it
  takes is its true footprint at each moment of the turn, so as it widens both
  neighbours are pushed out; an object whose front is narrower than its side (camera,
  duck, compass) also opens up room around itself, so every hover pushes. Nothing is scaled.
  Widths are each object's real outline (a hull of its geometry) as the lens sees it
  where it stands, so at rest every gap is the same 24px, edge to edge. Its caption sits
  under the shelf line, below the object, so it never covers another object.
- **Case study ending**: the last sideways slide is labelled "Next" with a "Read case
  study" button. It is ink (`.p-end--dark`, `data-dark`, light button) and the nav
  turns dark over it. Black means one thing only, "this story is over": no other
  slide inside a case study is ink (quotes sit on cream).
  Below the story: the Backyard band (as on Selected work), then Say hi.
- **Results** (`.results-loop`): an endless row of every number from both case
  studies. Drifts on its own, pauses on hover, can be dragged or scrolled sideways
  (trackpad, or Shift + wheel) anywhere across the section; an up-down scroll moves
  the page on. No first or last card.
- **Brands** (`.brand-tiles`): six client logos in their own colours, 2 rows of 3
  cream tiles (`--r-md`): G20, MAHE Bengaluru, Vizury / Manohar International Airport,
  Ledure, Oxford Bookstore (its 100 years logo: the work was the centenary). Sage and
  the linen brand are left out on purpose, so both case studies stay anonymous. Each
  logo is sized by visual area, not width (`--w` per logo), so a long wordmark and a
  square badge weigh the same; multiply blending melts any white box into the tile.
  Under the grid, "and more" in Lead, ink-soft.
- **Snap** (`data-snap`): full-screen sections never stop half on screen; the page
  glides to the nearest clean edge in the direction you were scrolling.
- **Footer**: ink, with cream text and one pink word; the page lifts off it with
  rounded corners and `--sh-lift`. A two-line message, then two stacked columns: Around the house (pages)
  on the left, Elsewhere (Instagram, LinkedIn, Email) on the right.
- **Numbers**: only percentages and multiples; no absolute client figures anywhere.
- **Pink on hover**: words in headings turn pink as a whole word (`.accent`); numbers
  and stats turn pink only under the cursor (the lens). The lens is applied in one
  place, the `LENS` selector in site.js: result cards, case study stats, work slide
  stats, stat tiles and chart values.
- **Charts** (`.ch`, case studies): hand-built, no library. Ink bars on cream tracks,
  pink for the one value that matters, cream-2 for the rest. Values in Gloock, labels
  in Small, title in Strong, source in Caption. Forms: bars (`.ch-bars`), stacked
  columns (`.ch-cols`), donuts (`.ch-donut`), timeline (`.ch-time`), eras
  (`.ch-eras`), stat tiles (`.p-mini`). Values are percentages, multiples or an index
  (Base = the period before). Bars grow in once (`.grow` → `.in`).
- **Case study panels**: text panels share one top line; chart panels are 80% wide
  and split into words (up to 440px) and chart (`.p-split`). Statement, quote, opening
  and closing panels stay centred.
- **Backyard**: an even four-column grid of tiles with a little play in size and
  height. A tile opens a full-screen lightbox after Clay Boan's Boanyard: the name
  centred at the bottom in Focus · Title, 3 to 6 pictures scattered around it in an
  arrangement made for that number, floating gently, the
  page behind blurred under a soft colour per brand (`TINT` in backyard.js; use
  cream-2 for neutral). Opening, closing and stepping are quick plain fades (0.28s
  in, 0.2s out), and only once that project's pictures are loaded: all of them
  preload while the page is idle, a project first when the pointer reaches its tile.
- **Selected work → Backyard**: no second button. A full-screen band with a
  section title and a drifting row of Backyard pictures is itself the link (the
  cursor says "Explore"), so Say hi is the only button on screen.
- **Page transition**: a light, curved sheet with a faint blurred glow (after
  Supersolid); the new page settles in from a soft blur.
- **Music**: one loop for home, about and backyard; a slower, drum-free version for
  reading on the work and case study pages. It carries on from page to page.
- **Placeholder images**: product renders from Poly Haven models and textures and
  public-domain photos (CC0), in assets/img and assets/video, until real ones arrive.
- **Cursor labels**: short and plain, a word or two: Dive in (case studies), More
  (Backyard tiles), Explore (the Backyard band), Soon (not out yet), Drag (the
  results row), Hover on an object (the shelf).
- **Cursor**: a 10px ring with a 1px line. It is ink over light surfaces and cream
  over dark ones (anything marked `data-dark`, the footer, the loader, the hero
  while the rays show), with a faint halo for mid tones. No blend modes.

## 5. Trade-offs

- **Light (300) display weight** vs the 500 the references use: kept, because thin
  type is part of the site's voice. It is offset by smaller, better-spaced steps,
  so it reads as deliberate, not weak.
- **One-screen sections** give a calm, poster-like rhythm but cap how much each
  section can hold. Anything longer belongs on its own page (case studies, Backyard).
- **Colour-switching cursor** costs a hit test every six frames; cheap, and it is
  the only way to stay visible over images and gradients.
- **Fluid sizes with clamps** mean no breakpoint jumps for type, but sizes must be
  checked at the extremes (360px phones, 1920px screens) after any token change.

## 6. Revisit when

- Real case study images and videos arrive (check text space on the left of each).
- Real photos replace the placeholder art (case study images, About photos).

## Loader textures

Eight grayscale sunflower close-ups (`assets/img/macro/s0–s7.jpg`, 360 × 450, about
300 KB together), drawn from the plant's anatomy by `tools/sunflower.py`, not
photographed: the seed head's florets on the golden-angle spiral (137.5°), a ray
petal's parallel veins converging at its base, the leaf underside with its three
main veins from the base, the ripe striped seeds, the overlapping
bracts behind the head, open disc florets (five lobes, anther tube, curled style
arms), the hispid stem, and a drift of pollen. They are soft on purpose: mostly
tone and pattern, very little relief, gently warped so nothing sits on a perfect
grid, uneven blotches of tone, shallow focus, a little bloom, no pure blacks or
whites, fine grain. Dark and light grounds
alternate so every flick reads.

## Music

One calm piece on a single loop, made to read through (`tools/music.py`, rendered
offline, about 1.4 MB for both stems, loaded only when sound is turned on). Warm,
consonant chords with Peter Cat Recording Co.'s gentle nostalgic turn (Fmaj9, Am7,
Bbmaj7, Bbm6), a laid-back swing at 84 bpm, and Tame Impala's colour kept subtle:
a softly phased pad, a round melodic bass, quiet drums and a touch of tape. No
trumpet, no sections, no lead line. A 46-second seamless loop in two stems that
play in step: the bed (Rhodes chords and pad sitting about 3dB back, so the Rhodes
melody, the bass and the light percussion come through) everywhere, and soft drums, which fade
out on Selected work and case studies. The loader is silent; "Click to enable
sound" starts the music as the loader finishes fading (0.85s), fading in over
1.2s. The nav's sound button fades in over 1.5s.
